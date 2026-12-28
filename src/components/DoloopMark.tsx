export function DoloopMark({ className = '', full = false }: { className?: string; full?: boolean }) {
  if (!full) return <img aria-hidden="true" className={className} src="/brand/deletuto-symbol-blue.svg" width="30" height="27" alt="" />
  return <span className="deletuto-logo">
    <img className="logo-light" src="/brand/deletuto-primary.svg" width="152" height="39" alt="DELETUTO" />
    <img className="logo-dark" src="/brand/deletuto-dark.svg" width="152" height="39" alt="DELETUTO" />
    <img className="logo-print" src="/brand/deletuto-angular-alternative.svg" width="152" height="39" alt="DELETUTO" />
  </span>
}
