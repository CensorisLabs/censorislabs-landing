import { useEffect, useRef, useState } from 'react'

import { PRODUCTS } from '../data/products'
import { useLanguage } from '../i18n'
import { findAsset, type Release } from '../lib/releases'

type Status = 'idle' | 'hashing' | 'match' | 'mismatch' | 'error' | 'large'

function expectedHex(digest?: string) {
  return digest ? digest.replace(/^sha256:/i, '').toLowerCase() : ''
}

function readTarget() {
  try {
    const params = new URLSearchParams(window.location.search || window.location.hash.split('?')[1] || '')
    const match = PRODUCTS.find(product => product.id === params.get('app'))
    return {
      appId: match?.id ?? PRODUCTS[0]?.id ?? '',
      platform: params.get('platform') === 'android' ? 'android' as const : 'windows' as const,
      linked: Boolean(match),
    }
  } catch {
    return { appId: PRODUCTS[0]?.id ?? '', platform: 'windows' as const, linked: false }
  }
}

export default function ChecksumVerifier({ releases }: { releases: Release[] }) {
  const { t } = useLanguage()
  const [target] = useState(readTarget)
  const [appId, setAppId] = useState(target.appId)
  const [platform, setPlatform] = useState<'windows' | 'android'>(target.platform)
  const [status, setStatus] = useState<Status>('idle')
  const [actual, setActual] = useState('')
  const [fileName, setFileName] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!target.linked) return
    const timer = window.setTimeout(() => document.getElementById('verify-title')?.scrollIntoView({ block: 'start' }), 60)
    return () => window.clearTimeout(timer)
  }, [target.linked])

  const match = findAsset(releases, appId, platform)
  const expected = expectedHex(match?.asset.digest)

  const reset = () => {
    setStatus('idle')
    setActual('')
    setFileName('')
    setDragging(false)
    if (inputRef.current) inputRef.current.value = ''
  }

  const chooseApp = (value: string) => {
    setAppId(value)
    reset()
  }

  const choosePlatform = (value: 'windows' | 'android') => {
    setPlatform(value)
    reset()
  }

  const verify = async (file?: File) => {
    if (!file || !expected) return
    setFileName(file.name)
    setActual('')
    if (file.size > 120 * 1024 * 1024) {
      setStatus('large')
      return
    }
    setStatus('hashing')
    try {
      if (!crypto.subtle) throw new Error('Subtle crypto unavailable')
      const buffer = await file.arrayBuffer()
      const hash = await crypto.subtle.digest('SHA-256', buffer)
      const hex = [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('')
      setActual(hex)
      setStatus(hex === expected ? 'match' : 'mismatch')
    } catch {
      setStatus('error')
    }
  }

  return (
    <section className="bp-verify" aria-labelledby="verify-title">
      <p className="bp-eyebrow">{t('LOCAL CHECK · SHA-256', 'स्थानीय जाँच · SHA-256')}</p>
      <h2 id="verify-title">{t('Verify the installer you downloaded.', 'आपने जो इंस्टॉलर डाउनलोड किया, उसे सत्यापित करें।')}</h2>
      <p>{t('Pick the app and platform, then choose the file. Hashing happens in this tab; the file is never uploaded.', 'ऐप और प्लेटफ़ॉर्म चुनें, फिर फ़ाइल चुनें। हैशिंग इस टैब में होती है; फ़ाइल कभी अपलोड नहीं होती।')}</p>

      <div className="bp-verify__controls">
        <label>{t('App', 'ऐप')}
          <select value={appId} onChange={event => chooseApp(event.target.value)}>
            {PRODUCTS.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
          </select>
        </label>
        <label>{t('Platform', 'प्लेटफ़ॉर्म')}
          <select value={platform} onChange={event => choosePlatform(event.target.value as 'windows' | 'android')}>
            <option value="windows">Windows (.exe)</option>
            <option value="android">Android (.apk)</option>
          </select>
        </label>
        <label
          className={`bp-verify__file ${dragging ? 'bp-verify__file--active' : ''}`}
          onDragOver={event => { event.preventDefault(); if (expected) setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            event.preventDefault()
            setDragging(false)
            if (expected) void verify(event.dataTransfer.files[0])
          }}
        >
          {t('Installer file', 'इंस्टॉलर फ़ाइल')}
          <input ref={inputRef} type="file" accept=".exe,.apk,application/octet-stream" disabled={!expected} onChange={event => verify(event.target.files?.[0])} />
          {expected && <span className="bp-verify__drop">{t('or drop the installer here', 'या इंस्टॉलर यहाँ छोड़ें')}</span>}
        </label>
      </div>

      {!expected && <p className="bp-verify__note">{t('No published SHA-256 digest for this selection yet.', 'इस चयन के लिए अभी प्रकाशित SHA-256 डाइजेस्ट नहीं है।')}</p>}
      {expected && (
        <div className="bp-verify__expected">
          <span>{t('PUBLISHED SHA-256', 'प्रकाशित SHA-256')} · {match?.release.tag_name}</span>
          <code>{expected}</code>
        </div>
      )}
      {status === 'hashing' && <p className="bp-verify__note" role="status">{t('Hashing on this device…', 'इस डिवाइस पर हैश हो रहा है…')}</p>}
      {status === 'match' && <p className="bp-verify__result bp-verify__result--ok" role="status">● {t('MATCH', 'मेल खाता है')} · {fileName}</p>}
      {status === 'mismatch' && <p className="bp-verify__result bp-verify__result--bad" role="status">✕ {t('MISMATCH — do not run this file', 'मेल नहीं खाता — यह फ़ाइल न चलाएँ')} · {fileName}</p>}
      {status === 'large' && <p className="bp-verify__result bp-verify__result--bad" role="status">{t('That file is larger than 120 MB. Check that you chose the installer.', 'वह फ़ाइल 120 MB से बड़ी है। जाँचें कि आपने इंस्टॉलर चुना है।')}</p>}
      {status === 'error' && <p className="bp-verify__result bp-verify__result--bad" role="status">{t('Could not hash this file in this browser.', 'यह ब्राउज़र इस फ़ाइल को हैश नहीं कर सका।')}</p>}
      {actual && <div className="bp-verify__expected"><span>{t('YOUR FILE SHA-256', 'आपकी फ़ाइल का SHA-256')}</span><code>{actual}</code></div>}
    </section>
  )
}
