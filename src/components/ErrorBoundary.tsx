import { Component, type ReactNode } from 'react'

type Failure = 'offline' | 'render' | null

export class ErrorBoundary extends Component<{ children: ReactNode }, { failure: Failure }> {
  state: { failure: Failure } = { failure: null }

  static getDerivedStateFromError() {
    return { failure: navigator.onLine ? 'render' : 'offline' }
  }

  componentDidCatch(error: Error) {
    if (this.state.failure === 'offline') {
      // A failed lazy import stays rejected until the document is reloaded.
      window.addEventListener('online', this.retry, { once: true })
    } else {
      console.error('UI failed to load', error.name)
    }
  }

  componentWillUnmount() {
    window.removeEventListener('online', this.retry)
  }

  retry = () => { if (navigator.onLine) window.location.reload() }

  render() {
    if (!this.state.failure) return this.props.children
    const offline = this.state.failure === 'offline'
    return (
      <div role="alert" style={{ padding: 32, maxWidth: 560, margin: '10vh auto', color: 'rgb(var(--content-primary))', fontFamily: 'system-ui' }}>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>{offline ? 'You are offline' : 'This screen could not load'}</h1>
        <p style={{ color: 'rgb(var(--content-secondary))', marginBottom: 16 }}>
          {offline ? 'This page needs a connection. We will retry when you reconnect.' : 'Check your connection and retry. If the problem continues, contact support.'}
        </p>
        <button onClick={this.retry} style={{ padding: '10px 16px', borderRadius: 8, border: '1px solid rgb(var(--border-control))', background: 'rgb(var(--surface-raised))', color: 'rgb(var(--content-primary))' }}>Retry</button>
      </div>
    )
  }
}
