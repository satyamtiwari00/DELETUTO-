import type { MentorProvider, MentorRequestInput } from './types'

/**
 * Demo mode: static, rule-based guidance. It is NOT an AI model and every reply is
 * labelled as a demo in the interface. It exists so the app is usable without a key.
 */
export const demoProvider: MentorProvider = {
  id: 'demo',
  async send(input: MentorRequestInput) {
    const c = input.challenge
    const last = input.history[input.history.length - 1]?.content ?? ''
    let reply: string

    if (input.mode === 'hint') {
      if (c) {
        reply = `**Hint ${input.hintLevel} of 3 (written by the challenge author)**\n\n${c.hints[input.hintLevel - 1]}`
      } else {
        reply = 'Hints belong to a challenge. Open a challenge workspace and ask for a hint there.'
      }
    } else if (input.mode === 'debug') {
      const hasCode = /```|error|exception|traceback|undefined|cannot|failed/i.test(last)
      reply = hasCode
        ? 'Here is a debugging routine you can follow while the live mentor is off:\n\n1. Read the first line of the error. It usually names the problem.\n2. Find the file and line it points to.\n3. Check what you expected that line to receive and what it actually received.\n4. Change one thing, then run again.\n5. If the message changes, you are making progress.\n\nConnect the live mentor for an explanation of your specific error.'
        : 'To debug this, paste the code that fails, the exact error message, and what you expected to happen. Then work through: read the error, find the line, compare expected and actual values, change one thing at a time.'
    } else if (c) {
      const next = c.steps[0]
      reply = `You are working on "${c.title}".\n\nGoal: ${c.objective}\n\nA good next move is step one: **${next.title}**. ${next.detail}\n\nThis is a fixed demo reply. It does not read your question. Turn on the live mentor in Settings for answers about your specific problem.`
    } else {
      reply =
        'This is a fixed demo reply and it does not read your question. Open a challenge to get structured steps and hints, or connect the live mentor for personalised answers.'
    }
    return { reply, source: 'demo' }
  },
}
