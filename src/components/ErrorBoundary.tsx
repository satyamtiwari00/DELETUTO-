import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(error: Error) { console.error('UI crashed:', error.message) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" style={{ padding: 32, maxWidth: 560, margin: '10vh auto', color: 'rgb(var(--content-primary))', fontFamily: 'system-ui' }}>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>Something went wrong</h1>
        <p style={{ color: 'rgb(var(--content-secondary))', marginBottom: 16 }}>The screen failed to render. Your saved progress is stored in this browser and has not been deleted.</p>
        <button onClick={() => location.reload()} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid rgb(var(--border-control))', background: 'rgb(var(--surface-raised))', color: 'rgb(var(--content-primary))' }}>Reload</button>
      </div>
    )
  }
}
