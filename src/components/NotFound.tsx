import { useLanguage } from '../i18n'

export default function NotFound({ route }: { route: string }) {
  const { t } = useLanguage()
  return (
    <section className="section suite-page" aria-labelledby="notfound-title">
      <div className="container">
        <p className="eyebrow">{t('404 · NO ROUTE IN THIS BLUEPRINT', '404 · इस ब्लूप्रिंट में यह रास्ता नहीं')}</p>
        <h1 className="suite-page-title" id="notfound-title">{t('That page is not on the drawing.', 'वह पेज ड्राइंग पर नहीं है।')}</h1>
        <p className="suite-lede">
          {t('No page matches', 'कोई पेज नहीं मिला')} <code>{route || '#/'}</code>. {t('It may have moved, or the link may be incomplete.', 'हो सकता है वह हट गया हो, या लिंक अधूरा हो।')}
        </p>
        <div className="bp-note__foot">
          <a className="bp-btn bp-btn--solid" href="#/apps">{t('BROWSE APPS', 'ऐप देखें')}</a>
          <a className="bp-btn" href="#/notes">{t('FIELD NOTES', 'फ़ील्ड नोट्स')}</a>
          <a className="bp-btn" href="#/status">{t('RELEASE STATUS', 'रिलीज़ स्थिति')}</a>
          <a className="bp-btn" href="#top">{t('HOME', 'होम')}</a>
          <button type="button" className="bp-btn" onClick={() => window.dispatchEvent(new Event('open-command-palette'))}>{t('SEARCH SITE', 'साइट खोजें')} ⌘K</button>
        </div>
      </div>
    </section>
  )
}
