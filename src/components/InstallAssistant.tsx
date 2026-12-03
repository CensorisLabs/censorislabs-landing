import { useEffect, useState } from 'react'

import { useLanguage } from '../i18n'
import { findAsset, getReleases } from '../lib/releases'

type Platform = 'windows' | 'android'

export default function InstallAssistant({ appId, appName, androidOnly = false }: { appId: string; appName: string; androidOnly?: boolean }) {
  const { lang, t } = useLanguage()
  const [platform, setPlatform] = useState<Platform>(androidOnly ? 'android' : 'windows')
  const [digest, setDigest] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    getReleases()
      .then(data => {
        if (!alive) return
        const match = findAsset(data, appId, platform)
        setDigest(match?.asset.digest || '')
      })
      .catch(() => { if (alive) setDigest('') })
    return () => { alive = false }
  }, [appId, platform])

  const copy = async () => {
    if (!digest) return
    try {
      await navigator.clipboard.writeText(digest)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const steps = platform === 'windows'
    ? lang === 'hi'
      ? [
          'इस पेज की वर्ज़न सूची से .exe डाउनलोड करें।',
          'फ़ाइल खोलें। “Windows protected your PC” दिखे तो More info चुनें।',
          'फ़ाइल का नाम चुने वर्ज़न से मिलाएँ, फिर Run anyway चुनें।',
          'इंस्टॉलर पूरा करें। ऐप स्थानीय चलता है और खाता नहीं माँगता।',
        ]
      : [
          'Download the .exe from the version list on this page.',
          'Open the file. If “Windows protected your PC” appears, choose More info.',
          'Check the file name matches the version you chose, then choose Run anyway.',
          'Finish the installer. The app runs locally and does not ask for an account.',
        ]
    : lang === 'hi'
      ? [
          'इस पेज की वर्ज़न सूची से .apk डाउनलोड करें।',
          'ब्राउज़र चेतावनी दे तो Download anyway या Keep चुनें।',
          'संकेत आने पर ब्राउज़र या फ़ाइल मैनेजर को unknown apps इंस्टॉल करने दें।',
          'Play Protect अज्ञात कहे तो More details → Install anyway चुनें।',
        ]
      : [
          'Download the .apk from the version list on this page.',
          'If the browser warns about the file, choose Download anyway or Keep.',
          'Allow your browser or file manager to install unknown apps when prompted.',
          'If Play Protect says the app is unrecognised, choose More details → Install anyway.',
        ]

  return (
    <aside className="bp-install" aria-labelledby="install-title">
      <div className="bp-install__head">
        <div>
          <p className="bp-eyebrow">{t('INSTALL ASSISTANT', 'इंस्टॉल सहायक')} · {appName.toUpperCase()}</p>
          <h2 id="install-title">{t('Walk through it once.', 'एक बार साथ चलें।')}</h2>
        </div>
        <div className="bp-install__tabs" role="tablist" aria-label={t('Platform', 'प्लेटफ़ॉर्म')}>
          {!androidOnly && <button type="button" role="tab" aria-selected={platform === 'windows'} className={platform === 'windows' ? 'bp-whatif__tab bp-whatif__tab--active' : 'bp-whatif__tab'} onClick={() => setPlatform('windows')}>WINDOWS</button>}
          <button type="button" role="tab" aria-selected={platform === 'android'} className={platform === 'android' ? 'bp-whatif__tab bp-whatif__tab--active' : 'bp-whatif__tab'} onClick={() => setPlatform('android')}>ANDROID</button>
        </div>
      </div>

      <ol className="bp-install__steps">
        {steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, '0')}</span>{step}</li>)}
      </ol>

      <div className="bp-install__hash">
        <p className="bp-eyebrow">{t('SHA-256 CHECKSUM', 'SHA-256 चेकसम')}</p>
        <code>{digest || t('No checksum published for this asset yet.', 'इस एसेट के लिए अभी चेकसम प्रकाशित नहीं।')}</code>
        <button type="button" className="bp-btn" onClick={copy} disabled={!digest}>{copied ? t('[ COPIED ]', '[ कॉपी हुआ ]') : t('[ COPY HASH ]', '[ हैश कॉपी करें ]')}</button>
      </div>
      <p className="suite-checkout-note">{t('A checksum proves the file matches the published asset. It does not prove the publisher is trustworthy. Only download from this page or the official GitHub releases.', 'चेकसम साबित करता है कि फ़ाइल प्रकाशित एसेट से मेल खाती है। यह प्रकाशक के भरोसेमंद होने का सबूत नहीं। सिर्फ़ इस पेज या आधिकारिक GitHub रिलीज़ से डाउनलोड करें।')}</p>
    </aside>
  )
}
