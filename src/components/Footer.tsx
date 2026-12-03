import InstallApp from './InstallApp'
import type { LegalDocId } from './Legal'

interface FooterProps {
  onOpenLegal: (doc: LegalDocId) => void
}

export default function Footer({ onOpenLegal }: FooterProps) {
  return (
    <footer className="bp-footer" aria-label="Site footer">
      <div className="container">
        <div className="bp-footer__block">
          <div className="bp-footer__left">
            <p className="bp-eyebrow">ARCHITECTURAL TITLE BLOCK</p>
            <h3>CENSORISLABS // LOCAL-FIRST SOFTWARE</h3>
            <p>STUDIO COORDINATES · INDIA · BUILD v0.0.0 · ZERO TELEMETRY</p>
          </div>
          <div className="bp-footer__links">
            <InstallApp />
            <a href="https://github.com/censorislabs" target="_blank" rel="noreferrer noopener">GITHUB</a>
            <a href="#/compare">COMPARE</a>
            <a href="#/notes">NOTES</a>
            <a href="#/status">STATUS</a>
            <a href="#/matrix">MATRIX</a>
            <a href="#/playground">PLAYGROUND</a>
            <a href="#/security">SECURITY</a>
            <a href="#/accessibility">ACCESSIBILITY</a>
            <a href="#/roadmap">ROADMAP</a>
            <a href="mailto:hello@censorislabs.online">CONTACT</a>
            <button type="button" onClick={() => onOpenLegal('terms')}>TERMS</button>
            <button type="button" onClick={() => onOpenLegal('privacy')}>PRIVACY</button>
            <button type="button" onClick={() => onOpenLegal('disclaimer')}>DISCLAIMER</button>
          </div>
        </div>
        <div className="bp-footer__base">
          <span>© {new Date().getFullYear()} CENSORISLABS. ALL RIGHTS RESERVED.</span>
          <span>NO COOKIES · FONTS SELF-HOSTED · DATA ON DEVICE</span>
        </div>
      </div>
    </footer>
  )
}
