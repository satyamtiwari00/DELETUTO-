import manifest from './tinyasrManifest.json'

const ROOT = '/voice/tinyasr-v1/'
export type VoiceLanguage = 'hi' | 'en'
const PACKS: Record<VoiceLanguage, keyof typeof manifest> = { hi: 'hi-mr-ur.tzf.gz', en: 'en-ru-uk.tzf.gz' }
type Word = { text: string; join?: boolean }
type RecognitionEvent = { type: string; words?: Word[]; open?: Word[]; tail?: Word[] }
type EngineMessage = { type: string; text?: string; ev?: RecognitionEvent[] }
export function joinWords(words: Word[]) { return words.map((w, i) => (i && !w.join ? ' ' : '') + w.text).join('') }

async function asset(name: keyof typeof manifest, signal: AbortSignal, progress: (fraction: number) => void): Promise<ArrayBuffer> {
  const entry = manifest[name], parts: ArrayBuffer[] = []
  let done = 0
  for (const path of entry.parts) {
    const res = await fetch(ROOT + path, { signal, credentials: 'omit' })
    if (!res.ok) throw new Error('Could not download the voice model. Check your connection and retry.')
    const reader = res.body?.getReader()
    if (!reader) throw new Error('This browser cannot stream the model.')
    const chunks: Uint8Array<ArrayBuffer>[] = []
    for (;;) {
      const { value, done: end } = await reader.read()
      if (end) break
      chunks.push(value); done += value.length
      if (done > entry.bytes) { await reader.cancel(); throw new Error('Invalid model size.') }
      progress(done / entry.bytes)
    }
    parts.push(await new Blob(chunks).arrayBuffer())
  }
  const bytes = await new Blob(parts).arrayBuffer()
  if (bytes.byteLength !== entry.bytes) throw new Error('Incomplete voice model download.')
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('')
  if (digest !== entry.sha256) throw new Error('Voice model integrity check failed.')
  if (name.endsWith('.gz')) return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return bytes
}

export class TinyAsr {
  private worker: Worker | null = null
  private controller = new AbortController()
  private pending: { expect: string; resolve: () => void; reject: (err: Error) => void } | null = null
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private node: AudioWorkletNode | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private words: Word[] = []
  private open: Word[] = []
  private tail: Word[] = []
  private onText: ((text: string) => void) | null = null
  private closed = false
  private stopping = false
  private onError: (message: string) => void
  private onAutoStop: () => void
  private lang: VoiceLanguage
  constructor(lang: VoiceLanguage, onError: (s: string) => void, onAutoStop: () => void) {
    this.lang = lang; this.onError = onError; this.onAutoStop = onAutoStop
  }
  private request(message: Record<string, unknown>, expect: string, transfer: Transferable[] = []) {
    return new Promise<void>((resolve, reject) => {
      if (!this.worker || this.closed) { reject(new Error('Voice session closed.')); return }
      const timer = setTimeout(() => { this.pending = null; reject(new Error('Voice model timed out. Try again.')) }, 90_000)
      this.pending = { expect, resolve: () => { clearTimeout(timer); this.pending = null; resolve() }, reject: err => { clearTimeout(timer); this.pending = null; reject(err) } }
      this.worker.postMessage(message, transfer)
    })
  }
  async load(progress: (s: string, percent: number) => void) {
    if (!globalThis.WebAssembly || !globalThis.DecompressionStream || !globalThis.crypto?.subtle) throw new Error('This browser does not support offline voice typing. Try current Chrome or Edge.')
    const s = this.controller.signal
    progress('Preparing speech engine', 0)
    const wasm = await asset('tinyasr.wasm', s, p => progress('Preparing speech engine', p * 5))
    const vad = await asset('silero_vad.onnx.gz', s, p => progress('Preparing speech detector', 5 + p * 5))
    if (this.closed) throw new Error('Voice session closed.')
    const w = new Worker(ROOT + 'recognition-worker.js')
    this.worker = w
    w.onmessage = ({ data: m }: MessageEvent<EngineMessage>) => {
      if (this.closed) return
      if (m.type === 'error') { const err = new Error(m.text?.split('\n')[0] || 'Speech recognition failed.'); if (this.pending) this.pending.reject(err); else { this.close(); this.onError('Speech recognition stopped. Retry voice typing.') }; return }
      if (m.type === 'events' && this.onText) {
        for (const e of m.ev ?? []) {
          if (e.type === 'commit') { this.words.push(...(e.words ?? [])); this.open = []; this.tail = [] }
          else if (e.type === 'replace') { this.words = e.words ?? []; this.open = []; this.tail = [] }
          else if (e.type === 'partial') { this.open = e.open ?? []; this.tail = e.tail ?? [] }
        }
        this.onText(joinWords([...this.words, ...this.open, ...this.tail]))
      }
      if (this.pending?.expect === m.type) this.pending.resolve()
    }
    w.onerror = () => { const err = new Error('Voice engine could not start. Retry or type instead.'); if (this.pending) this.pending.reject(err); else { this.close(); this.onError(err.message) } }
    await this.request({ type: 'init', wasm, vad, threads: 1 }, 'ready', [wasm, vad])
    const filename = PACKS[this.lang]
    const buf = await asset(filename, s, p => progress('Downloading language model', 10 + p * 90))
    progress('Preparing the model', 100)
    await this.request({ type: 'model', file: filename.replace('.gz', ''), buf }, 'loaded', [buf])
  }
  async start(onText: (text: string) => void, onLevel?: (rms: number) => void, preparedContext?: AudioContext) {
    if (this.closed || !this.worker || this.ctx) throw new Error('Voice session is not ready.')
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone unavailable on this browser.')
    if (!globalThis.AudioContext || !globalThis.AudioWorkletNode) throw new Error('Microphone processing unsupported. Try Chrome or Edge.')
    this.words = []; this.open = []; this.tail = []; this.onText = onText
    const ctx = preparedContext ?? new AudioContext()
    this.ctx = ctx
    try {
      await ctx.resume()
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      if (this.closed) { stream.getTracks().forEach(t => t.stop()); throw new Error('Voice session closed.') }
      this.stream = stream
      await ctx.audioWorklet.addModule(ROOT + 'mic-worklet.js')
      if (this.closed) throw new Error('Voice session closed.')
      const node = new AudioWorkletNode(ctx, 'mentor-mic')
      this.node = node
      const source = ctx.createMediaStreamSource(stream), silent = ctx.createGain(); silent.gain.value = 0
      this.worker.postMessage({ type: 'start', file: PACKS[this.lang].replace('.gz', ''), lang: this.lang })
      node.port.onmessage = ({ data: x }: MessageEvent<Float32Array>) => { if (!this.closed && !this.stopping) {
        if (onLevel) { let power = 0; for (const sample of x) power += sample * sample; onLevel(Math.sqrt(power / Math.max(1, x.length))) }
        this.worker?.postMessage({ type: 'audio', x }, [x.buffer])
      } }
      stream.getAudioTracks().forEach(t => { t.onended = () => { if (!this.closed && !this.stopping) this.onAutoStop() } })
      source.connect(node); node.connect(silent); silent.connect(ctx.destination)
      this.timer = setTimeout(this.onAutoStop, 60_000)
    } catch (e) { this.releaseMic(); throw e }
  }
  private releaseMic() {
    clearTimeout(this.timer)
    this.stream?.getTracks().forEach(t => { t.onended = null; t.stop() }); this.stream = null
    if (this.node) { this.node.port.onmessage = null; this.node.disconnect(); this.node = null }
    void this.ctx?.close().catch(() => {}); this.ctx = null
  }
  async stop() {
    if (this.closed || this.stopping) return
    this.stopping = true; this.releaseMic()
    try { await this.request({ type: 'stop' }, 'stopped'); this.onText?.(joinWords(this.words)) }
    finally { this.onText = null; this.stopping = false }
  }
  close() {
    this.closed = true; this.controller.abort(); this.releaseMic(); this.pending?.reject(new Error('Voice session closed.'))
    this.worker?.terminate(); this.worker = null; this.onText = null
  }
}
