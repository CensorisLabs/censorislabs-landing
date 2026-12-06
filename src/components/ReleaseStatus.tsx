import { useCallback, useEffect, useState } from 'react'

import { PRODUCTS } from '../data/products'
import { useLanguage } from '../i18n'
import { findAsset, getReleases, type Release } from '../lib/releases'

export default function ReleaseStatus() {
  const { lang, t } = useLanguage()
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN'
  const [releases, setReleases] = useState<Release[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [updated, setUpdated] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState<'all' | 'published' | 'missing'>('all')

  const load = useCallback(async (force: boolean) => {
    setRefreshing(true)
    try {
      const data = await getReleases(force)
      setReleases(data)
      setFailed(false)
      setUpdated(Date.now())
    } catch {
      setFailed(true)
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    let alive = true
    getReleases()
      .then(data => { if (alive) { setReleases(data); setUpdated(Date.now()) } })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && updated && Date.now() - updated > 5 * 60 * 1000) void load(true)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [load, updated])

  const latest = (appId: string, platform: 'windows' | 'android') => findAsset(releases ?? [], appId, platform)

  const rows = PRODUCTS.map(product => {
    const win = latest(product.id, 'windows')
    const android = latest(product.id, 'android')
    const newest = win && android
      ? (new Date(win.release.published_at ?? 0) > new Date(android.release.published_at ?? 0) ? win : android)
      : win ?? android
    const date = newest ? new Date(newest.asset.updated_at || newest.release.published_at || 0).toLocaleDateString(locale) : '—'
    const status = newest ? 'PUBLISHED' : product.id === 'reading-tracker' ? 'WEB ONLY' : 'NOT PUBLISHED'
    return {
      id: product.id,
      name: product.name,
      windows: win?.release.tag_name ?? '—',
      windowsHref: win?.asset.browser_download_url,
      windowsDigest: win?.asset.digest ?? '',
      android: android?.release.tag_name ?? '—',
      androidHref: android?.asset.browser_download_url,
      androidDigest: android?.asset.digest ?? '',
      latest: newest?.release.tag_name ?? '—',
      built: date,
      status,
      downloads: (win?.asset.download_count ?? 0) + (android?.asset.download_count ?? 0),
    }
  })

  const filteredRows = rows.filter(row => filter === 'all' || (filter === 'published' ? row.status !== 'NOT PUBLISHED' : row.status === 'NOT PUBLISHED'))

  const exportCsv = () => {
    const escape = (value: string) => {
      const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
      return `"${safe.replaceAll('"', '""')}"`
    }
    const lines = [
      ['App', 'Windows', 'Windows URL', 'Windows SHA-256', 'Android', 'Android URL', 'Android SHA-256', 'Latest', 'Built', 'Status', 'Downloads'],
      ...rows.map(row => [row.name, row.windows, row.windowsHref ?? '', row.windowsDigest, row.android, row.androidHref ?? '', row.androidDigest, row.latest, row.built, row.status, String(row.downloads)]),
    ]
    const blob = new Blob([lines.map(line => line.map(escape).join(',')).join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'censorislabs-release-status.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="section suite-page" aria-labelledby="status-title">
      <div className="container">
        <a className="suite-back" href="#/apps">← {t('All apps', 'सभी ऐप')}</a>
        <p className="eyebrow">{t('RELEASE STATUS · VERIFIED ARTIFACTS', 'रिलीज़ स्थिति · सत्यापित आर्टिफ़ैक्ट')}</p>
        <h1 className="suite-page-title" id="status-title">{t('What is actually published.', 'असल में क्या प्रकाशित है।')}</h1>
        <p className="suite-lede">{t('Live from the public GitHub release API. An app without a matching asset is shown as not published — never as a dead download button.', 'सार्वजनिक GitHub रिलीज़ API से लाइव। जिस ऐप की मिलती एसेट नहीं है वह प्रकाशित नहीं दिखता — कभी भी मृत डाउनलोड बटन के रूप में नहीं।')}</p>

        <div className="bp-release-tools">
          <p>{updated ? t(`Updated ${new Date(updated).toLocaleTimeString(locale)}. Cached for five minutes.`, `${new Date(updated).toLocaleTimeString(locale)} पर अपडेट हुआ। पाँच मिनट के लिए कैश।`) : t('Reading release metadata…', 'रिलीज़ मेटाडेटा पढ़ा जा रहा है…')}</p>
          <div>
            <button type="button" className="bp-btn" onClick={() => load(true)} disabled={refreshing}>{refreshing ? t('REFRESHING…', 'रीफ़्रेश हो रहा है…') : t('REFRESH NOW', 'अभी रीफ़्रेश करें')}</button>
            <button type="button" className="bp-btn" onClick={exportCsv} disabled={!releases || !rows.length}>{t('EXPORT CSV', 'CSV निर्यात')}</button>
            <a className="bp-btn" href="/releases.xml">{t('RELEASE FEED', 'रिलीज़ फ़ीड')} ↗</a>
          </div>
          <div className="bp-release-filters" role="group" aria-label={t('Filter release rows', 'रिलीज़ पंक्तियाँ छाँटें')}>
            {([['all', 'ALL', 'सभी'], ['published', 'PUBLISHED', 'प्रकाशित'], ['missing', 'MISSING', 'अनुपलब्ध']] as const).map(([value, label, hindi]) => (
              <button key={value} type="button" className={`bp-btn ${filter === value ? 'bp-btn--solid' : ''}`} aria-pressed={filter === value} onClick={() => setFilter(value)}>{t(label, hindi)}</button>
            ))}
          </div>
        </div>

        {failed && <p className="bp-status__error" role="alert">{t('The release API is unreachable right now. Status is unknown; check GitHub directly.', 'रिलीज़ API अभी उपलब्ध नहीं है। स्थिति अज्ञात है; GitHub पर सीधे देखें।')}</p>}
        {!releases && !failed && <p className="bp-status__loading" role="status">{t('Reading release metadata…', 'रिलीज़ मेटाडेटा पढ़ा जा रहा है…')}</p>}

        {releases && (
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label={t('Release status by app', 'ऐप के अनुसार रिलीज़ स्थिति')}>
              <thead><tr><th>{t('APP', 'ऐप')}</th><th>{t('WINDOWS', 'विंडोज़')}</th><th>{t('ANDROID', 'एंड्रॉइड')}</th><th>{t('LATEST', 'नवीनतम')}</th><th>{t('BUILT', 'बिल्ड')}</th><th>{t('STATUS', 'स्थिति')}</th><th>{t('DOWNLOADS', 'डाउनलोड')}</th></tr></thead>
              <tbody>
                {filteredRows.length === 0 && <tr><td colSpan={7}>{t('No apps match this filter.', 'इस फ़िल्टर से कोई ऐप नहीं मिलता।')}</td></tr>}
                {filteredRows.map(row => (
                  <tr key={row.name}>
                    <td className="bp-table__name"><a className="bp-link" href={`#/apps/${row.id}`}>{row.name}</a></td>
                    <td>{row.windowsHref ? <a className="bp-link" href={row.windowsHref} target="_blank" rel="noreferrer noopener" aria-label={t(`${row.name} Windows ${row.windows} download`, `${row.name} Windows ${row.windows} डाउनलोड`)}>{row.windows} ↓</a> : row.windows}</td>
                    <td>{row.androidHref ? <a className="bp-link" href={row.androidHref} target="_blank" rel="noreferrer noopener" aria-label={t(`${row.name} Android ${row.android} download`, `${row.name} Android ${row.android} डाउनलोड`)}>{row.android} ↓</a> : row.android}</td>
                    <td>{row.latest}</td>
                    <td>{row.built}</td>
                    <td>{t(row.status, row.status === 'PUBLISHED' ? 'प्रकाशित' : row.status === 'WEB ONLY' ? 'सिर्फ़ वेब' : 'प्रकाशित नहीं')}</td>
                    <td>{row.downloads ? row.downloads.toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="suite-checkout-note">{t('App names open the local detail page. Version links download that published asset from GitHub in a new tab.', 'ऐप नाम स्थानीय विवरण पेज खोलते हैं। वर्ज़न लिंक वह प्रकाशित एसेट GitHub से नए टैब में डाउनलोड करते हैं।')}</p>
          </div>
        )}

        <div className="bp-status__notes">
          <p className="bp-eyebrow">{t('KNOWN ISSUES', 'ज्ञात समस्याएँ')}</p>
          <p>{t('No crash or data-loss reports are currently tracked on this page. Installer warnings are expected for a new publisher and are explained on each app page.', 'इस पेज पर अभी कोई क्रैश या डेटा-हानि रिपोर्ट दर्ज नहीं है। नए प्रकाशक के लिए इंस्टॉलर चेतावनियाँ अपेक्षित हैं और हर ऐप पेज पर समझाई गई हैं।')}</p>
          <p className="suite-checkout-note">{t('Status reflects release assets, not whether a build has been manually tested on every device.', 'स्थिति रिलीज़ एसेट दिखाती है, यह नहीं कि बिल्ड को हर डिवाइस पर मैन्युअल रूप से परखा गया है।')}</p>
        </div>
      </div>
    </section>
  )
}
