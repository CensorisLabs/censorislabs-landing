import { useLanguage } from '../i18n'
import InstallApp from './InstallApp'
import type { LegalDocId } from './Legal'

interface FooterProps {
  onOpenLegal: (doc: LegalDocId) => void
}

export default function Footer({ onOpenLegal }: FooterProps) {
  const { t } = useLanguage()
  return (
    <footer className="bp-footer" aria-label={t('Site footer', 'साइट फ़ुटर')}>
      <div className="container">
        <div className="bp-footer__block">
          <div className="bp-footer__left">
            <p className="bp-eyebrow">{t('ARCHITECTURAL TITLE BLOCK', 'आर्किटेक्चरल टाइटल ब्लॉक')}</p>
            <h3>CENSORISLABS // LOCAL-FIRST SOFTWARE</h3>
            <p>{t('STUDIO COORDINATES · INDIA', 'स्टूडियो स्थान · भारत')} · BUILD v{__APP_VERSION__} · {t('ZERO TELEMETRY', 'शून्य टेलीमेट्री')}</p>
          </div>
          <div className="bp-footer__links">
            <InstallApp />
            <a href="https://github.com/censorislabs" target="_blank" rel="noreferrer noopener">GITHUB</a>
            <a href="#/compare">{t('COMPARE', 'तुलना')}</a>
            <a href="#/notes">{t('NOTES', 'नोट्स')}</a>
            <a href="#/status">{t('STATUS', 'स्थिति')}</a>
            <a href="#/matrix">{t('MATRIX', 'मैट्रिक्स')}</a>
            <a href="#/playground">{t('PLAYGROUND', 'प्लेग्राउंड')}</a>
            <a href="#/data">{t('YOUR DATA', 'आपका डेटा')}</a>
            <a href="#/help">{t('HELP', 'सहायता')}</a>
            <a href="#/security">{t('SECURITY', 'सुरक्षा')}</a>
            <a href="#/accessibility">{t('ACCESSIBILITY', 'सुगम्यता')}</a>
            <a href="#/roadmap">{t('ROADMAP', 'रोडमैप')}</a>
            <a href="mailto:hello@censorislabs.online">{t('CONTACT', 'संपर्क')}</a>
            <button type="button" onClick={() => onOpenLegal('terms')}>{t('TERMS', 'शर्तें')}</button>
            <button type="button" onClick={() => onOpenLegal('privacy')}>{t('PRIVACY', 'निजता')}</button>
            <button type="button" onClick={() => onOpenLegal('disclaimer')}>{t('DISCLAIMER', 'अस्वीकरण')}</button>
          </div>
        </div>
        <div className="bp-footer__base">
          <span>© {new Date().getFullYear()} CENSORISLABS. {t('ALL RIGHTS RESERVED.', 'सर्वाधिकार सुरक्षित।')}</span>
          <span>{t('NO COOKIES · FONTS SELF-HOSTED · DATA ON DEVICE', 'कोई कुकी नहीं · फ़ॉन्ट स्वयं-होस्टेड · डेटा डिवाइस पर')}</span>
        </div>
      </div>
    </footer>
  )
}
