import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { failed: boolean }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CensorisLabs render failure', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    const hindi = typeof localStorage !== 'undefined' && localStorage.getItem('censorislabs-language') === 'hi'
    return (
      <main id="main" className="section suite-page" tabIndex={-1}>
        <div className="container">
          <p className="eyebrow">{hindi ? 'साइट · रेंडर विफल' : 'SITE · RENDER FAILED'}</p>
          <h1 className="suite-page-title">{hindi ? 'यह पेज लोड नहीं हो सका।' : 'This page could not load.'}</h1>
          <p className="suite-lede">
            {hindi
              ? 'कोई डेटा सर्वर पर नहीं भेजा गया। पेज फिर से लोड करें; अगर समस्या रहे तो होम पर लौटें।'
              : 'Nothing was sent to a server. Reload the page; if the problem continues, return home.'}
          </p>
          <div className="bp-note__foot">
            <button type="button" className="bp-btn bp-btn--solid" onClick={() => window.location.reload()}>
              {hindi ? 'फिर से लोड करें' : 'RELOAD PAGE'}
            </button>
            <a className="bp-btn" href="#top">{hindi ? 'होम' : 'HOME'}</a>
            <a className="bp-btn" href="mailto:hello@censorislabs.online">{hindi ? 'संपर्क' : 'CONTACT'}</a>
          </div>
        </div>
      </main>
    )
  }
}
