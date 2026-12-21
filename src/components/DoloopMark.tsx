export function DoloopMark({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`doloop-identity ${className}`}>
    <img className="doloop-identity-dark" src="/doloop-mark-dark.png" width="30" height="27" alt="" />
    <img className="doloop-identity-light" src="/doloop-mark-light.png" width="30" height="27" alt="" />
  </span>
}
