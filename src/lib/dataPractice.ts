import { EVIDENCE_LIMIT } from './triageLab'

export const dataPath = [
  { id: 'library-turnout-chart', mode: 'Guided', label: 'Practice with a worked process', description: 'Turn library counts into comparable rates and build a labelled chart. Written hints help when you get stuck.' },
  { id: 'compare-repair-rates', mode: 'Independent', label: 'Choose your own approach', description: 'Compare first-visit repair rates. Decide what to show, check your numbers and defend a recommendation.' },
  { id: 'allocate-clinic-slot', mode: 'Transfer', label: 'Adapt to a new rule', description: 'Move from comparing rates to allocating a clinic slot. A minimum sample size changes which option is eligible.' },
] as const

type Row = { id: string; label: string; total: number; success: number }
type Exercise = {
  mode: 'Independent' | 'Transfer'
  columns: readonly [string, string]
  choiceLabel: string
  overall?: boolean
  minimum?: number
  rows: readonly Row[]
}

export const exercises: Record<string, Exercise | undefined> = {
  'compare-repair-rates': {
    mode: 'Independent',
    columns: ['Repair jobs', 'Fixed on first visit'],
    choiceLabel: 'Highest first-visit repair rate',
    rows: [
      { id: 'river', label: 'River Bench', total: 50, success: 30 },
      { id: 'hill', label: 'Hill Bench', total: 20, success: 15 },
      { id: 'park', label: 'Park Bench', total: 10, success: 7 },
    ],
  },
  'allocate-clinic-slot': {
    mode: 'Transfer',
    columns: ['Requests', 'Unserved'],
    choiceLabel: 'Clinic that should receive the extra slot',
    overall: true,
    minimum: 20,
    rows: [
      { id: 'oak', label: 'Oak Clinic', total: 10, success: 7 },
      { id: 'maple', label: 'Maple Clinic', total: 20, success: 11 },
      { id: 'pine', label: 'Pine Clinic', total: 50, success: 22 },
    ],
  },
}

export function checkDataPractice(exercise: Exercise, answers: Record<string, string>, choice: string) {
  const rows: { id: string; label: string; ok: boolean }[] = []
  const isRate = (raw: string | undefined, numerator: number, denominator: number) => {
    const s = raw?.trim() ?? ''
    if (s.length > 12 || !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(s)) return false
    const number = Number(s)
    // Display precision is one decimal place; exact equivalent representations also work.
    return number >= 0 && number <= 100 && Math.abs(number - numerator / denominator * 100) <= 0.050000001
  }
  for (const { id, label, success, total } of exercise.rows) {
    rows.push({ id, label: label + ' rate', ok: isRate(answers[id], success, total) })
  }
  if (exercise.overall) {
    const totals = exercise.rows.reduce((sum, row) => ({ students: sum.students + row.total, success: sum.success + row.success }), { students: 0, success: 0 })
    rows.push({ id: 'overall', label: 'Combined rate', ok: isRate(answers.overall, totals.success, totals.students) })
  }
  const best = exercise.rows.filter(row => row.total >= (exercise.minimum ?? 0))
    .sort((a, b) => b.success * a.total - a.success * b.total)[0]
  rows.push({ id: 'choice', label: exercise.choiceLabel, ok: best?.id === choice })
  return rows
}

export function dataPracticeEvidence(mode: Exercise['mode'], count: number) {
  return 'DELETUTO · Data practice check (' + mode + ')\n' + count + '/' + count +
    ' dataset checks passed in this browser. Checks cover the entered numbers and selection, not the submitted project or written reasoning.'
}

export function appendDataPracticeEvidence(existing: string, block: string): string | null {
  if (existing.split('\n\n').includes(block)) return existing
  const combined = existing ? existing + '\n\n' + block : block
  return combined.length <= EVIDENCE_LIMIT ? combined : null
}
