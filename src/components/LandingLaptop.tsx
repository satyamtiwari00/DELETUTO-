import { useEffect, useRef, useState } from 'react'
import { RotateCw } from 'lucide-react'

const OPEN = '/hero/laptop-open.webp'
const CLOSED = '/hero/laptop-closed.webp'
const FILM = '/hero/laptop-opening.mp4'
const WEBM = '/hero/laptop-opening.webm'

/** An inline, optional product film. Never intercepts input or blocks the landing page. */
export function LandingLaptop() {
  const stage = useRef<HTMLDivElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const attempted = useRef(false)
  const [showFilm, setShowFilm] = useState(false)
  const [finished, setFinished] = useState(false)
  const [staticOnly, setStaticOnly] = useState(false)

  function showOpen() {
    film.current?.pause()
    setShowFilm(false)
    setFinished(true)
  }

  function play() {
    const video = film.current
    if (!video) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { showOpen(); return }
    attempted.current = true
    setFinished(false)
    setShowFilm(false)
    if (!video.getAttribute('src')) video.src = video.canPlayType('video/webm; codecs="vp9"') ? WEBM : FILM
    video.muted = true
    video.pause()
    video.currentTime = 0
    void video.play().catch(showOpen)
  }

  useEffect(() => {
    const node = stage.current
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    const preferStatic = () => media.matches || Boolean(connection?.saveData)
    const change = () => {
      if (preferStatic()) { setStaticOnly(true); showOpen() }
      else setStaticOnly(false)
    }
    change()
    media.addEventListener('change', change)
    if (preferStatic()) return () => media.removeEventListener('change', change)
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !attempted.current) {
        observer?.disconnect()
        play()
      }
    }, { threshold: 0.15 })
    if (node && observer) observer.observe(node)
    else if (!attempted.current) play()
    return () => { observer?.disconnect(); media.removeEventListener('change', change) }
  }, [])

  return <figure className="land-laptop">
    <div className="land-laptop-stage" ref={stage}>
      <div className="land-laptop-motion">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcSet={OPEN} />
          <img src={finished ? OPEN : CLOSED} alt="Matte-black laptop showing a real DELETUTO practice workspace with code and automated checks." width="960" height="618" loading="eager" decoding="async" />
        </picture>
        <video ref={film} className={showFilm ? 'land-laptop-film is-playing' : 'land-laptop-film'}
          width="960" height="618" muted playsInline preload="none" aria-hidden="true" tabIndex={-1}
          onPlaying={() => setShowFilm(true)}
          onEnded={() => setFinished(true)}
          onError={showOpen} />
      </div>
    </div>
    <figcaption className="land-laptop-caption">
      <span>Web Development · Accessible Navigation Drawer · Actual automated checks</span>
      <button className="land-laptop-replay" onClick={play} type="button" hidden={staticOnly} aria-label="Replay laptop animation"><RotateCw size={14} aria-hidden /> Replay animation</button>
    </figcaption>
  </figure>
}
