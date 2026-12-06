import { useState } from 'react'

import { useLanguage } from '../i18n'

type StorageKind = 'local' | 'session'

type KeyRow = {
  key: string
  kind: StorageKind
  label: string
  labelHi: string
  description: string
  descriptionHi: string
}

const KEYS: KeyRow[] = [
  {
    key: 'censorislabs-language',
    kind: 'local',
    label: 'Language',
    labelHi: 'भाषा',
    description: 'English or Hindi interface preference.',
    descriptionHi: 'अंग्रेज़ी या हिंदी इंटरफ़ेस की पसंद।',
  },
  {
    key: 'censorislabs-site-theme',
    kind: 'local',
    label: 'Accent theme',
    labelHi: 'रंग थीम',
    description: 'The accent colour you selected.',
    descriptionHi: 'आपका चुना हुआ रंग।',
  },
  {
    key: 'censorislabs-site-performance',
    kind: 'local',
    label: 'Low-end mode',
    labelHi: 'लो-एंड मोड',
    description: 'Whether reduced effects are enabled.',
    descriptionHi: 'क्या कम इफ़ेक्ट चालू हैं।',
  },
  {
    key: 'censorislabs-recent-pages',
    kind: 'local',
    label: 'Recent pages',
    labelHi: 'हाल के पेज',
    description: 'Up to five page names shown in search. No content is stored.',
    descriptionHi: 'खोज में दिखने वाले पाँच पेज नाम तक। कोई सामग्री नहीं रखी जाती।',
  },
  {
    key: 'censorislabs-playground-notes',
    kind: 'local',
    label: 'Playground notes',
    labelHi: 'प्लेग्राउंड नोट्स',
    description: 'The notes you created on the data playground page.',
    descriptionHi: 'डेटा प्लेग्राउंड पेज पर बनाए आपके नोट्स।',
  },
  {
    key: 'censorislabs-roadmap-votes',
    kind: 'local',
    label: 'Roadmap votes',
    labelHi: 'रोडमैप वोट',
    description: 'Your local priorities. They are never sent anywhere.',
    descriptionHi: 'आपकी स्थानीय प्राथमिकताएँ। ये कहीं नहीं भेजी जाती हैं।',
  },
  {
    key: 'censorislabs-stack-audit',
    kind: 'local',
    label: 'Stack audit answers',
    labelHi: 'स्टैक ऑडिट जवाब',
    description: 'The categories and answers used to calculate your score.',
    descriptionHi: 'आपका स्कोर निकालने के लिए इस्तेमाल की गई श्रेणियाँ और जवाब।',
  },
  {
    key: 'censorislabs-arcade-best',
    kind: 'local',
    label: 'Arcade high score',
    labelHi: 'आर्केड हाई स्कोर',
    description: 'One number for Packet Snake.',
    descriptionHi: 'Packet Snake के लिए एक संख्या।',
  },
  {
    key: 'censorislabs-releases-cache-v2',
    kind: 'session',
    label: 'Release metadata cache',
    labelHi: 'रिलीज़ मेटाडेटा कैश',
    description: 'Public GitHub release data, kept for five minutes in this tab.',
    descriptionHi: 'सार्वजनिक GitHub रिलीज़ डेटा, इस टैब में पाँच मिनट के लिए।',
  },
]

function read(storage: StorageKind, key: string) {
  try {
    return (storage === 'local' ? localStorage : sessionStorage).getItem(key)
  } catch {
    return null
  }
}

function byteSize(value: string | null) {
  if (!value) return 0
  try {
    return new Blob([value]).size
  } catch {
    return value.length
  }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

export default function LocalData() {
  const { lang, t } = useLanguage()
  const showHi = lang === 'hi'
  const [, setRevision] = useState(0)
  const [armed, setArmed] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const rows = KEYS.map(item => {
    const raw = read(item.kind, item.key)
    return { ...item, raw, size: byteSize(raw) }
  })

  const total = rows.reduce((sum, row) => sum + row.size, 0)
  const present = rows.filter(row => row.raw !== null)

  const refresh = (nextMessage = '') => {
    setArmed(null)
    setMessage(nextMessage)
    setRevision(value => value + 1)
  }

  const clearOne = (row: KeyRow) => {
    if (armed !== row.key) {
      setArmed(row.key)
      window.setTimeout(() => setArmed(current => current === row.key ? null : current), 4000)
      return
    }
    try {
      ;(row.kind === 'local' ? localStorage : sessionStorage).removeItem(row.key)
    } catch {
      // Blocked storage has nothing to clear.
    }
    refresh(t(`${row.label} cleared.`, `${row.labelHi} साफ़ किया गया।`))
  }

  const clearAll = () => {
    if (armed !== '__all__') {
      setArmed('__all__')
      window.setTimeout(() => setArmed(current => current === '__all__' ? null : current), 4000)
      return
    }
    for (const row of KEYS) {
      try {
        ;(row.kind === 'local' ? localStorage : sessionStorage).removeItem(row.key)
      } catch {
        // Continue clearing what is reachable.
      }
    }
    refresh(t('All CensorisLabs browser data cleared.', 'CensorisLabs का सारा ब्राउज़र डेटा साफ़ किया गया।'))
  }

  const exportAll = () => {
    const payload = {
      format: 'censorislabs-browser-data',
      version: 1,
      exportedAt: new Date().toISOString(),
      localStorage: Object.fromEntries(rows.filter(row => row.kind === 'local' && row.raw !== null).map(row => [row.key, row.raw])),
      sessionStorage: Object.fromEntries(rows.filter(row => row.kind === 'session' && row.raw !== null).map(row => [row.key, row.raw])),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'censorislabs-browser-data.json'
    link.click()
    URL.revokeObjectURL(url)
    setMessage(t('Exported a JSON copy of this browser data.', 'इस ब्राउज़र डेटा की JSON प्रति निर्यात हुई।'))
  }

  return (
    <section className="section suite-page" aria-labelledby="data-title">
      <div className="container">
        <a className="suite-back" href="#top">← {t('Home', 'होम')}</a>
        <p className="eyebrow">{t('YOUR DATA · THIS BROWSER', 'आपका डेटा · यह ब्राउज़र')}</p>
        <h1 className="suite-page-title" id="data-title">{t('See exactly what this site stored.', 'देखें कि इस साइट ने क्या सहेजा है।')}</h1>
        <p className="suite-lede">
          {t('No cookies. No server copy. These are the only keys this site writes, with their size and purpose. Export or clear them here.', 'कोई कुकी नहीं। कोई सर्वर प्रति नहीं। ये ही वे कुंजियाँ हैं जो यह साइट लिखती है, उनका आकार और मक़सद। यहीं निर्यात या साफ़ करें।')}
        </p>

        <div className="bp-release-tools">
          <p>{t('Total browser storage used', 'कुल ब्राउज़र स्टोरेज')} · <strong>{formatBytes(total)}</strong> · {present.length}/{KEYS.length} {t('keys present', 'कुंजियाँ मौजूद')}</p>
          <div>
            <button type="button" className="bp-btn" onClick={exportAll} disabled={!present.length}>{t('EXPORT ALL', 'सब निर्यात करें')}</button>
            <button type="button" className={`bp-btn ${armed === '__all__' ? 'bp-btn--solid' : ''}`} onClick={clearAll} disabled={!present.length}>
              {armed === '__all__' ? t('CONFIRM CLEAR ALL', 'सब साफ़ करने की पुष्टि') : t('CLEAR ALL', 'सब साफ़ करें')}
            </button>
          </div>
        </div>

        {message && <p className="bp-playground__message" role="status">{message}</p>}

        <div className="bp-table-wrap">
          <table className="bp-table" aria-label={t('Browser storage used by this site', 'इस साइट का ब्राउज़र स्टोरेज')}>
            <thead>
              <tr>
                <th>{t('DATA', 'डेटा')}</th>
                <th>{t('PURPOSE', 'मक़सद')}</th>
                <th>{t('STORAGE', 'स्टोरेज')}</th>
                <th>{t('SIZE', 'आकार')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.key}>
                  <td className="bp-table__name">{showHi ? row.labelHi : row.label}</td>
                  <td>{showHi ? row.descriptionHi : row.description}</td>
                  <td>{row.kind === 'local' ? t('LOCAL', 'लोकल') : t('SESSION', 'सत्र')}</td>
                  <td>{row.raw === null ? '—' : formatBytes(row.size)}</td>
                  <td>
                    <button type="button" className="bp-btn bp-btn--tiny" onClick={() => clearOne(row)} disabled={row.raw === null}>
                      {armed === row.key ? t('CONFIRM', 'पुष्टि') : t('CLEAR', 'साफ़')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="suite-checkout-note">
          {t('This page cannot see other sites’ storage, browser cookies, passwords or downloads. Clearing site data in browser settings removes the same keys.', 'यह पेज दूसरी साइटों का स्टोरेज, ब्राउज़र कुकीज़, पासवर्ड या डाउनलोड नहीं देख सकता। ब्राउज़र सेटिंग्स में साइट डेटा साफ़ करने से यही कुंजियाँ हटती हैं।')}
        </p>
        <p className="suite-checkout-note">
          <a className="bp-link" href="#/playground">{t('Open the data playground', 'डेटा प्लेग्राउंड खोलें')} ↗</a>
        </p>
      </div>
    </section>
  )
}
