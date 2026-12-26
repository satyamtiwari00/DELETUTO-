import type { SourceCheck } from './lib/sourceCheck'
import type { DebugEntry } from './lib/debugJournal'
import type { TriageRuns } from './lib/triageLab'

export type Level = 'Beginner' | 'Intermediate' | 'Advanced'
export const LEVELS: Level[] = ['Beginner', 'Intermediate', 'Advanced']

export interface Subskill {
  id: string
  name: string
  summary: string
}

export interface Domain {
  id: string
  name: string
  icon: string
  summary: string
  subskills: Subskill[]
}

export interface Criterion {
  id: string
  label: string
  description: string
  weight: number
  improvement: string
}

export interface Challenge {
  id: string
  title: string
  domainId: string
  subskillId: string
  level: Level
  relatedSkills?: { domainId: string; subskillId: string; label: string }[]
  context: string
  objective: string
  estimatedMinutes: number
  steps: { id: string; title: string; detail: string }[]
  deliverables: { id: string; label: string; detail: string }[]
  hints: string[]
  criteria: Criterion[]
  tools: string[]
}

export type Status = 'in_progress' | 'submitted' | 'revision' | 'completed'
export type Visibility = 'private' | 'portfolio'
export type Language = import('../api/_lib/mentorCore').Lang
export type MentorMode = 'ask' | 'simple' | 'debug' | 'guide' | 'hint'

export interface AiUseDisclosure {
  used: boolean
  tools: string
  how: string
}

export interface Submission {
  id: string
  version: number
  url: string
  explanation: string
  evidence: string
  aiUse: AiUseDisclosure
  deliverablesDone: string[]
  selfScores: Record<string, number>
  submittedAt: string
  practiceSource?: { html: string; css: string }
}

export interface CriterionResult {
  id: string
  score: number
  comment: string
}

export interface EvalResult {
  kind: 'rules' | 'ai'
  createdAt: string
  criteria: CriterionResult[]
  percent: number
  passed: boolean
  strengths: string[]
  gaps: string[]
  suggestions: string[]
  model?: string
  note: string
}

export interface Evaluation {
  submissionId: string
  rules: EvalResult
  ai?: EvalResult
}

export interface ActivityEvent {
  type: 'started' | 'submitted' | 'revision' | 'completed'
  at: string
  version?: number
}

export interface Progress {
  challengeId: string
  status: Status
  startedAt: string
  updatedAt: string
  stepsDone: string[]
  notes: string
  /** Prevents account switching from uploading a cloud-restored draft to another account. */
  workspaceCloudOwner?: string
  workspaceCloudAppliedAt?: string
  triageRuns?: TriageRuns
  debugJournal?: DebugEntry[]
  sourceCheck?: SourceCheck
  hintsRevealed: number
  draft?: Partial<Omit<Submission, 'id' | 'version' | 'submittedAt'>>
  submissions: Submission[]
  evaluations: Record<string, Evaluation>
  completedAt?: string
  practiceReflection?: string
  visibility: Visibility
  events: ActivityEvent[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  at: string
  mode?: MentorMode
  source?: 'live' | 'demo'
  model?: string
}

export interface Settings {
  displayName: string
  mentorLanguage: Language
  demoMode: boolean
}
