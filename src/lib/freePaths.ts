export const freePaths = [
  { id: 'web', domainId: 'software', label: 'Web Development', to: '/web-pilot', description: 'Five HTML/CSS challenges and a landing-page capstone.', projects: ['study-checklist-web','habit-tracker-react','checklist-qa-pass','accessible-navigation-drawer','api-validation-tests'] },
  { id: 'communication', domainId: 'communication', label: 'Communication', to: '/free-path/communication', description: 'Write, recommend, resolve disagreements and present ideas.', projects: ['clear-action-email','club-room-decision-memo','three-minute-update','resolve-team-disagreement','communication-project-pitch'] },
  { id: 'design', domainId: 'creative', label: 'UI/UX Design', to: '/free-path/design', description: 'Build accessible interfaces and test practical user flows.', projects: ['mobile-booking-wireframe','accessible-event-notice','event-poster-hierarchy','ui-form-usability','ui-event-booking-capstone'] },
] as const
export function isAvailableChallenge(id: string): boolean {
  return freePaths.some(path => (path.projects as readonly string[]).includes(id))
}
export function isAvailableDomain(id: string): boolean {
  return freePaths.some(path => path.domainId === id)
}
