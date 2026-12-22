import { isAvailableChallenge } from './freePaths'
import { getChallenge } from '../data'
import type { Level, Status } from '../types'

export const JOURNEY_KEY = 'doloop:journey:v1'

type Question = { text: string; choices: readonly string[]; answer: number }
const q = (text: string, a: string, b: string, c: string, answer: number): Question => ({ text, choices: [a, b, c], answer })

export const journeyTracks = {
  web: { label: 'Web development', projects: ['study-checklist-web', 'habit-tracker-react', 'api-validation-tests'], questions: [
    q('What is HTML mainly for?', 'Page content and structure', 'Styling only', 'Database storage', 0),
    q('What should you use for a control that performs an action?', 'A paragraph', 'A button', 'A heading', 1),
    q('Which CSS layout works well for flexible cards in a row?', 'A fixed width on every card', 'Underlining', 'Flexbox or Grid', 2),
    q('What can keep a small checklist after a refresh in the same browser?', 'Current DOM state only', 'Browser local storage', 'A media query', 1),
    q('How would you check that a small API handles invalid input?', 'Test an invalid request and inspect the response', 'Only test a successful request', 'Rename the API route', 0),
  ]},
  data: { label: 'Data and spreadsheets', projects: ['library-turnout-chart', 'compare-repair-rates', 'allocate-clinic-slot'], questions: [
    q('Before calculating a total, what should you check?', 'The sheet tab colour', 'Missing values and units', 'The file name only', 1),
    q('Which chart compares counts across categories?', 'A map without labels', 'A blank axis', 'A bar chart', 2),
    q('One group has 4 successes in 10 tries; another has 6 in 20. Which rate is higher?', 'The first group', 'The second group', 'They are equal', 0),
    q('Why keep the original dataset unchanged?', 'It makes charts brighter', 'It lets you verify and reproduce edits', 'It removes missing cells', 1),
    q('What should a recommendation based on a small sample include?', 'Only the biggest number', 'A guarantee', 'An uncertainty or limitation', 2),
  ]},
  communication: { label: 'Communication', projects: ['clear-action-email','club-room-decision-memo','three-minute-update','resolve-team-disagreement','communication-project-pitch'], questions: [
    q('What should a decision memo tell the reader early?', 'The recommended action', 'Every detail in date order', 'The author’s favourite option with no reason', 0),
    q('What makes a request actionable?', 'General enthusiasm', 'An owner and a deadline', 'More adjectives', 1),
    q('What is a useful fallback?', 'A repeat of the first choice', 'A vague promise', 'A specific alternative tied to a condition', 2),
    q('What should a brief update put first?', 'The main point and why it matters', 'A list of unrelated details', 'A long apology', 0),
    q('How should you describe an estimate?', 'As a certainty', 'As an estimate, with the assumption that matters', 'Leave the units out', 1),
  ]},
  design: { label: 'UI/UX Design', projects: ['mobile-booking-wireframe','event-poster-hierarchy','accessible-event-notice','ui-form-usability','ui-event-booking-capstone','educational-reel-mission'], questions: [
    q('What should get the strongest emphasis on a poster?', 'The least useful detail', 'The key message', 'Every element equally', 1),
    q('Which gives readers an alternative to a colour-only warning?', 'A useful label or icon', 'A second shade of the same colour', 'A smaller font', 0),
    q('What is a quick way to test a poster?', 'Check how many effects it uses', 'Count the fonts', 'Ask someone what they understood at a glance', 2),
    q('What should an error message explain?', 'Only the color', 'What went wrong and how to fix it', 'An unrelated feature', 1),
    q('What helps you test a user flow?', 'Walk through a realistic user task', 'Count colors', 'Hide the confirmation', 0),
  ]},
  ai: { label: 'Applied AI', projects: ['support-triage-prompt', 'research-agent-design'], questions: [
    q('What makes an AI task instruction easier to test?', 'A specific input, output and success criterion', 'The word “perfect”', 'Only a trendy model name', 0),
    q('What belongs in a practice dataset for customer support?', 'Real private account records', 'Synthetic tickets with no real personal data', 'Plaintext passwords', 1),
    q('What helps you detect a brittle prompt?', 'Only one easy example', 'A longer system name', 'Cases where details are missing or ambiguous', 2),
    q('How should a research assistant handle an unverified claim?', 'Present it as proven', 'Label the uncertainty and check a reliable source', 'Hide the uncertainty', 1),
    q('What should an agent do before an external action that needs permission?', 'Ask for approval', 'Act and report later', 'Skip the log', 0),
  ]},
} as const satisfies Record<string, { label: string; projects: readonly string[]; questions: readonly Question[] }>

export const goals = ['Build a portfolio project', 'Prepare for work or an internship', 'Learn for fun'] as const
export const interests = ['Everyday problems', 'School or community', 'Creative projects', 'Technology'] as const
export type JourneyTrack = keyof typeof journeyTracks
export type Journey = { track: JourneyTrack; answers: number[]; goal: string; interest: string; project: string }

export function scoreAnswers(questions: readonly Question[], answers: readonly number[]) {
  return questions.reduce((score, item, i) => score + Number(answers[i] === item.answer), 0)
}

export function recommendProject(track: JourneyTrack, answers: readonly number[]) {
  const path = journeyTracks[track]
  const score = scoreAnswers(path.questions, answers)
  const suggested: Level = score === 5 ? 'Advanced' : score >= 3 ? 'Intermediate' : 'Beginner'
  const levels: Level[] = ['Beginner', 'Intermediate', 'Advanced']
  // Tracks without a matching higher task use a real lower-level task.
  return [...path.projects].reverse().find(id => {
    const level = getChallenge(id)?.level
    return isAvailableChallenge(id) && level && levels.indexOf(level) <= levels.indexOf(suggested)
  }) ?? path.projects[0]
}

export function readJourney(raw: string | null): Journey | null {
  try {
    if (!raw || raw.length > 3500) return null
    const data = JSON.parse(raw) as Journey | null
    if (!data || !Object.prototype.hasOwnProperty.call(journeyTracks, data.track)) return null
    const track = journeyTracks[data.track]
    if (!Array.isArray(data.answers) || data.answers.length !== track.questions.length ||
      !data.answers.every(n => Number.isInteger(n) && n >= 0 && n < 3) ||
      !goals.some(x => x === data.goal) || !interests.some(x => x === data.interest) ||
      !track.projects.some(x => x === data.project)) return null
    return data
  } catch { return null }
}

export function nextJourneyProject(journey: Journey, status: Status | 'not_started') {
  if (status !== 'completed') return null
  const projects: readonly string[] = journeyTracks[journey.track].projects
  const index = projects.indexOf(journey.project)
  return index >= 0 ? projects.slice(index + 1).find(isAvailableChallenge) ?? null : null
}

export function journeyDestination(id: string, status: Status | 'not_started') {
  if (status === 'completed') return { to: '/portfolio/' + id, label: 'Open portfolio proof' }
  if (status === 'submitted') return { to: '/evaluation/' + id, label: 'Review feedback' }
  return { to: '/workspace/' + id, label: status === 'revision' ? 'Revise your project' : status === 'not_started' ? 'Start project' : 'Continue in workspace' }
}
