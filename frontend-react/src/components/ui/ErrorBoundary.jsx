import { Component } from 'react'

/**
 * ErrorBoundary — catches unhandled React render errors and shows a
 * user-friendly fallback instead of a blank white screen.
 *
 * `resetKey`: when it changes (the page address), the error is cleared, so the
 * visitor can simply go somewhere else. `fallback` replaces the message, e.g.
 * null for decoration that may quietly go missing.
 */
export default class ErrorBoundary extends Component {
  state = { hasError: false, message: '', stack: '' }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
      stack:   import.meta.env.DEV ? (error?.stack || '') : '',
    }
  }

  componentDidCatch(error, info) {
    // In production you'd send this to an error monitoring service (e.g. Sentry)
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error, info)
    }
  }

  componentDidUpdate(before) {
    if (this.state.hasError && before.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, message: '', stack: '' })
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    if (this.props.fallback !== undefined) return this.props.fallback

    // A page file that didn't download, as each browser words it.
    const notLoaded = /dynamically imported module|importing a module script|module script failed|preload CSS/i.test(this.state.message)

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-6 py-16">
        <div className="text-center max-w-lg w-full">
          {/* Icon */}
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <i className="fas fa-triangle-exclamation text-primary text-3xl" aria-hidden="true" />
          </div>

          {/* SNC badge */}
          <div className="inline-flex items-center gap-2 text-xs font-bold text-primary bg-primary/8 border border-primary/15 px-3 py-1.5 rounded-full mb-4">
            <span className="text-primary">S</span><span className="text-accent">N</span><span className="text-primary">C</span>
            <span className="text-gray-400 font-normal ml-1">Error</span>
          </div>

          <h1 className="text-xl md:text-2xl font-extrabold uppercase font-heading text-dark mb-3">{notLoaded ? 'This page did not load' : 'Something went wrong'}</h1>
          <p className="text-muted text-sm leading-relaxed mb-2">
            {notLoaded
              ? 'The connection dropped before the page arrived.'
              : 'An unexpected error occurred on this page. If it keeps happening, please report it to us.'}
          </p>
          <p className="text-muted text-sm leading-relaxed mb-8">
            {notLoaded ? 'Check your internet, then try again.' : 'Try refreshing the page, or head back to the homepage.'}
          </p>

          {/* Dev-only stack trace */}
          {this.state.stack && (
            <details className="text-left mb-6 bg-gray-100 rounded-xl p-4">
              <summary className="text-xs font-semibold text-muted cursor-pointer mb-2">
                Error details (dev only)
              </summary>
              <pre className="text-xs text-red-600 overflow-auto whitespace-pre-wrap leading-relaxed">
                {this.state.message}{'\n\n'}{this.state.stack}
              </pre>
            </details>
          )}

          {/* Actions */}
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="btn-primary"
            >
              <i className="fas fa-rotate-right" /> Try again
            </button>
            <a href="/" className="btn-secondary">
              <i className="fas fa-home" /> Go home
            </a>
            <a href="mailto:info@sleeknexuscreative.com" className="btn-secondary">
              <i className="fas fa-envelope" /> Report it
            </a>
          </div>
        </div>
      </div>
    )
  }
}
