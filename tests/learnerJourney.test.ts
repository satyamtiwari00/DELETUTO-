import { describe, expect, it } from 'vitest'
import { getChallenge } from '../src/data'
import { journeyDestination, journeyTracks, nextJourneyProject, readJourney, recommendProject, scoreAnswers, type Journey } from '../src/lib/learnerJourney'

const web = journeyTracks.web
const correct = web.questions.map(item => item.answer)
const wrong = correct.map(n => (n + 1) % 3)
const sample: Journey = { track: 'web', answers: wrong, goal: 'Learn for fun', interest: 'Technology', project: web.projects[0] }

describe('learner journey', () => {
  it('offers real projects and five questions per skill', () => {
    for (const track of Object.values(journeyTracks)) {
      expect(track.questions).toHaveLength(5)
      expect(track.projects.every(id => getChallenge(id)?.steps.length)).toBe(true)
      expect(new Set(track.projects).size).toBe(track.projects.length)
    }
  })
  it('starts at the appropriate available level instead of inventing projects', () => {
    expect(scoreAnswers(web.questions, correct)).toBe(5)
    expect(recommendProject('web', wrong)).toBe('study-checklist-web')
    expect(recommendProject('web', [...correct.slice(0, 4), wrong[4]])).toBe('habit-tracker-react')
    expect(recommendProject('web', correct)).toBe('api-validation-tests')
    expect(recommendProject('communication', journeyTracks.communication.questions.map(q => q.answer))).toBe('communication-project-pitch')
  })
  it('restores only valid, bounded learning-path data', () => {
    expect(readJourney(JSON.stringify(sample))).toEqual(sample)
    expect(readJourney('not JSON')).toBeNull()
    expect(readJourney(JSON.stringify({ ...sample, track: '__proto__' }))).toBeNull()
    expect(readJourney(JSON.stringify({ ...sample, project: 'unknown' }))).toBeNull()
    expect(readJourney(JSON.stringify({ ...sample, answers: [42] }))).toBeNull()
  })
  it('routes the actual workspace, review, and proof status', () => {
    expect(journeyDestination(sample.project, 'revision').to).toBe('/workspace/study-checklist-web')
    expect(journeyDestination(sample.project, 'submitted').to).toBe('/evaluation/study-checklist-web')
    expect(journeyDestination(sample.project, 'completed').to).toBe('/portfolio/study-checklist-web')
  })
  it('unlocks the next real project only on completion', () => {
    for (const status of ['not_started', 'in_progress', 'revision', 'submitted'] as const) expect(nextJourneyProject(sample, status)).toBeNull()
    expect(nextJourneyProject(sample, 'completed')).toBe('habit-tracker-react')
    expect(nextJourneyProject({ ...sample, project: 'api-validation-tests' }, 'completed')).toBeNull()
  })
})
