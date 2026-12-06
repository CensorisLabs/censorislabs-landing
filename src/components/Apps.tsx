import { useEffect, useState } from 'react'

import { PRODUCTS, type Product } from '../data/products'
import { useLanguage } from '../i18n'
import { getReleases, type Release, type ReleaseAsset } from '../lib/releases'
import AppDemo from './AppDemo'
import InstallAssistant from './InstallAssistant'

const MAX_DOWNLOAD_BYTES = 100 * 1024 * 1024

const CATEGORIES = [
  ['all', 'All', 'सभी'],
  ['money', 'Money', 'पैसा'],
  ['health', 'Health', 'स्वास्थ्य'],
  ['reading', 'Reading', 'पठन'],
  ['news', 'News', 'समाचार'],
  ['home', 'Home', 'घर'],
  ['tech', 'Tech', 'टेक'],
  ['fun', 'Fun', 'मनोरंजन'],
  ['faith', 'Faith', 'आस्था'],
] as const

function CopyButton({ value }: { value: string }) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }
  return <button type="button" className="bp-btn bp-btn--tiny" onClick={copy}>{copied ? t('COPIED', 'कॉपी हुआ') : t('COPY HASH', 'हैश कॉपी करें')}</button>
}

function ProductCard({ product }: { product: Product }) {
  const { lang, t } = useLanguage()
  return <article className="suite-card"><div className="suite-card__top"><span className="suite-card__kind">{lang === 'hi' && product.kindHi ? product.kindHi : product.kind}</span><span className="suite-card__badge">{t('Free · every feature included', 'मुफ़्त · हर सुविधा शामिल')}</span></div><h3>{product.name}</h3><p>{lang === 'hi' && product.descriptionHi ? product.descriptionHi : product.description}</p><a className="suite-card__link" href={`#/apps/${product.id}`}>{t('View app and downloads', 'ऐप और डाउनलोड देखें')} <span aria-hidden="true">↗</span></a></article>
}
function useReleases(appId?: string) {
  const [releases, setReleases] = useState<Release[]>([])
  const [tag, setTag] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'empty' | 'error'>('idle')
  useEffect(() => {
    if (!appId) return
    let alive = true
    setState('loading')
    getReleases()
      .then(list => { if (alive) { setReleases(list); setTag(list[0]?.tag_name || ''); setState(list.length ? 'ready' : 'empty') } })
      .catch(() => { if (alive) setState('error') })
    return () => { alive = false }
  }, [appId])
  return { releases, tag, state }
}

function Downloads({ appId }: { appId: string }) {
  const { lang, t } = useLanguage()
  const { releases, tag, state } = useReleases(appId)
  const readingTracker = appId === 'reading-tracker'
  const readingTrackerApk = 'https://github.com/CensorisLabs/censorislabs-landing/releases/latest/download/reading-tracker-android.apk'
  const valid = (item?: ReleaseAsset) => !!item && item.size > 0 && item.size <= MAX_DOWNLOAD_BYTES
  const assetFor = (release: Release, platform: 'windows' | 'android') =>
    release.assets?.find(item => item.name.toLowerCase() === `${appId}-${platform}.${platform === 'windows' ? 'exe' : 'apk'}`)
  const versions = releases
    .map(release => ({ tag: release.tag_name, when: release.published_at, body: release.body, windows: assetFor(release, 'windows'), android: assetFor(release, 'android') }))
    .filter(v => v.windows || v.android)
  const latest = versions[0]
  const older = versions.slice(1)
  const latestAndroid = latest?.android
  const status = readingTracker
    ? (valid(latestAndroid)
        ? (lang === 'hi' ? `हस्ताक्षरित Android APK उपलब्ध · ${tag}।` : `Signed Android APK available · ${tag}.`)
        : t('Signed Android APK available to download below.', 'हस्ताक्षरित Android APK नीचे डाउनलोड के लिए उपलब्ध है।'))
    : state === 'loading' ? t('Checking releases…', 'रिलीज़ जाँची जा रही हैं…')
    : state === 'ready' && versions.length
      ? (lang === 'hi' ? `नवीनतम रिलीज़ ${tag} · ${versions.length} वर्ज़न प्रकाशित।` : `Latest release ${tag} · ${versions.length} version${versions.length === 1 ? '' : 's'} published.`)
    : state === 'ready' && releases.length ? t('No matching installer has been published for this app yet.', 'इस ऐप के लिए अभी मिलता इंस्टॉलर प्रकाशित नहीं हुआ है।')
    : state === 'error' ? t('The release service is unavailable; try again later.', 'रिलीज़ सेवा उपलब्ध नहीं है; बाद में फिर कोशिश करें।')
    : t('No installer has been published yet. Downloads activate after a successful release build.', 'अभी कोई इंस्टॉलर प्रकाशित नहीं हुआ। सफल रिलीज़ बिल्ड के बाद डाउनलोड चालू होंगे।')

  const versionCard = (v: (typeof versions)[number], isLatest: boolean) => (
    <div className={`suite-version ${isLatest ? 'suite-version--latest' : ''}`} key={v.tag}>
      <div className="suite-version__meta">
        {isLatest && <span className="suite-version__latest">{t('LATEST', 'नवीनतम')}</span>}
        <span className="suite-version__tag">{v.tag}</span>
        {v.when && <span className="suite-version__date">{new Date(v.when).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN')}</span>}
      </div>
      <div className="suite-version__actions">
        {v.windows && valid(v.windows) && <a className="btn btn--outline" href={v.windows.browser_download_url} rel="noreferrer">Windows (.exe) · {(v.windows.size / 1024 / 1024).toFixed(1)} MB</a>}
        {v.android && valid(v.android) && <a className="btn btn--outline" href={v.android.browser_download_url} rel="noreferrer">Android (.apk) · {(v.android.size / 1024 / 1024).toFixed(1)} MB</a>}
        {v.windows && !valid(v.windows) && <button className="btn btn--outline" type="button" disabled>Windows (.exe)</button>}
        {v.android && !valid(v.android) && <button className="btn btn--outline" type="button" disabled>Android (.apk)</button>}
      </div>
      <details className="suite-version__more">
        <summary>{t('Checksums & release notes', 'चेकसम और रिलीज़ नोट्स')}</summary>
        {v.windows?.digest && <div className="suite-version__hash"><span>EXE SHA-256</span><code>{v.windows.digest}</code><CopyButton value={v.windows.digest} /></div>}
        {v.windows?.digest && <a className="bp-link bp-link--sm" href={`#/matrix?app=${appId}&platform=windows`}>{t('VERIFY THIS EXE', 'इस EXE को सत्यापित करें')} ↗</a>}
        {v.android?.digest && <div className="suite-version__hash"><span>APK SHA-256</span><code>{v.android.digest}</code><CopyButton value={v.android.digest} /></div>}
        {v.android?.digest && <a className="bp-link bp-link--sm" href={`#/matrix?app=${appId}&platform=android`}>{t('VERIFY THIS APK', 'इस APK को सत्यापित करें')} ↗</a>}
        {!v.windows?.digest && !v.android?.digest && <p className="suite-checkout-note">{t('No checksum has been published for this version yet.', 'इस वर्ज़न के लिए अभी चेकसम प्रकाशित नहीं हुआ है।')}</p>}
        {v.body && <div className="suite-version__body">{v.body}</div>}
      </details>
    </div>
  )

  return <div className="suite-download-card">
    <div className="suite-download-card__intro">
      <p className="eyebrow">{readingTracker ? 'ANDROID' : 'WINDOWS + ANDROID'}</p>
      <h2>{t('App downloads', 'ऐप डाउनलोड')}</h2>
      <p>{status}</p>
    </div>
    <div className="suite-downloads">
      {readingTracker && (valid(latestAndroid)
        ? <a className="btn btn--outline" href={latestAndroid!.browser_download_url} rel="noreferrer">Android (.apk) · {(latestAndroid!.size / 1024 / 1024).toFixed(1)} MB</a>
        : <a className="btn btn--outline" href={readingTrackerApk} rel="noreferrer">Android (.apk)</a>)}
      {!readingTracker && latest && versionCard(latest, true)}
      {!readingTracker && older.length > 0 && (
        <details className="suite-versions">
          <summary>{t('OLDER VERSIONS', 'पुराने वर्ज़न')} · {older.length}</summary>
          <div className="suite-versions__list">{older.map(v => versionCard(v, false))}</div>
        </details>
      )}
      {!readingTracker && versions.length === 0 && state !== 'loading' && (
        <>
          <button className="btn btn--outline" type="button" disabled>Windows (.exe)</button>
          <button className="btn btn--outline" type="button" disabled>Android (.apk)</button>
        </>
      )}
    </div>
  </div>
}

function InstallWarning({ androidOnly = false }: { androidOnly?: boolean }) {
  const { lang, t } = useLanguage()
  return <aside className="suite-warning" aria-labelledby="install-warning-title">
    <p className="eyebrow">{t('BEFORE YOU INSTALL', 'इंस्टॉल से पहले')}</p>
    <h2 id="install-warning-title">{t('Why does my device show a warning?', 'मेरा डिवाइस चेतावनी क्यों दिखाता है?')}</h2>
    <p className="suite-warning__lede">{lang === 'hi' ? 'ये चेतावनियाँ इसका मतलब नहीं हैं कि ऐप हानिकारक बताया गया है। ये इसलिए दिखती हैं क्योंकि CensorisLabs के इंस्टॉलर Microsoft Store या Google Play के बजाय सीधे GitHub रिलीज़ से डाउनलोड होते हैं, और हमारी प्रकाशक पहचान नई है, इसलिए Windows और Android उसे अभी नहीं पहचानते। जिस इंस्टॉलर को डिवाइस ने पर्याप्त बार नहीं देखा, उसके लिए वही संकेत दिखाता है।' : 'These warnings do not mean the app was flagged as harmful. They appear because CensorisLabs installers are downloaded directly from GitHub releases instead of the Microsoft Store or Google Play, and our publisher identity is new, so Windows and Android do not recognise it yet. Your device shows the same prompt for any installer it has not seen enough of.'}</p>
    <div className="suite-feature-columns">
      {!androidOnly && <article className="suite-feature-card">
        <p className="eyebrow">WINDOWS</p>
        <h3>“Windows protected your PC”</h3>
        <p>{lang === 'hi' ? 'SmartScreen यह उन प्रकाशकों के इंस्टॉलरों के लिए दिखाता है जिनका उसके पास इतिहास नहीं है। Windows इंस्टॉलर अभी सशुल्क कोड-साइनिंग प्रमाणपत्र से हस्ताक्षरित नहीं है, इसलिए प्रकाशक अज्ञात दिखता है।' : 'SmartScreen shows this for installers from publishers it has no history with. The Windows installer is not signed with a paid code-signing certificate yet, so the publisher is listed as unknown.'}</p>
        <ol>
          <li>{lang === 'hi' ? <>नीली स्क्रीन पर <b>More info</b> चुनें।</> : <>Click <b>More info</b> on the blue screen.</>}</li>
          <li>{lang === 'hi' ? 'जाँचें कि फ़ाइल का नाम डाउनलोड किए ऐप से मेल खाता है।' : 'Check that the file name matches the app you downloaded.'}</li>
          <li>{lang === 'hi' ? <><b>Run anyway</b> चुनें।</> : <>Click <b>Run anyway</b>.</>}</li>
        </ol>
      </article>}
      <article className="suite-feature-card">
        <p className="eyebrow">ANDROID</p>
        <h3>{t('Unknown apps and Play Protect', 'अज्ञात ऐप और Play Protect')}</h3>
        <p>{lang === 'hi' ? 'Android हर उस APK के बारे में चेतावनी देता है जो Google Play से नहीं आता। APK CensorisLabs रिलीज़ कुंजी से हस्ताक्षरित है, लेकिन Play Protect ने उसे पहले नहीं देखा।' : 'Android warns about any APK that does not come from Google Play. The APK is signed with the CensorisLabs release key, but Play Protect has not seen it before.'}</p>
        <ol>
          <li>{lang === 'hi' ? <>अगर ब्राउज़र कहे कि फ़ाइल हानिकारक हो सकती है, तो <b>Download anyway</b> या <b>Keep</b> चुनें।</> : <>If your browser says the file may be harmful, choose <b>Download anyway</b> or <b>Keep</b>.</>}</li>
          <li>{lang === 'hi' ? <>संकेत आने पर ब्राउज़र या फ़ाइल मैनेजर को <b>Install unknown apps</b> की अनुमति दें। बाद में इसे बंद कर सकते हैं।</> : <>When asked, allow your browser or file manager to <b>Install unknown apps</b>. You can turn this off again afterwards.</>}</li>
          <li>{lang === 'hi' ? <>अगर Play Protect ऐप को अज्ञात कहे, तो <b>More details</b> पर टैप करें, फिर <b>Install anyway</b>।</> : <>If Play Protect calls the app unrecognised, tap <b>More details</b>, then <b>Install anyway</b>.</>}</li>
        </ol>
      </article>
    </div>
    <p className="suite-checkout-note">{t('Only install files downloaded from this page or the official CensorisLabs GitHub releases. If an installer came from anywhere else, do not run it.', 'सिर्फ़ इस पेज या आधिकारिक CensorisLabs GitHub रिलीज़ से डाउनलोड फ़ाइलें इंस्टॉल करें। अगर इंस्टॉलर कहीं और से आया है, तो उसे न चलाएँ।')}</p>
    <p className="suite-checkout-note"><a className="bp-link" href="#/help">{t('More install help and troubleshooting', 'और इंस्टॉल सहायता और समस्या-समाधान')} ↗</a></p>
  </aside>
}

export default function Apps({ appId }: { appId?: string }) {
  const { lang, t } = useLanguage()
  const [category, setCategory] = useState('all')
  const selected = PRODUCTS.find(product => product.id === appId)
  const listed = category === 'all' ? PRODUCTS : PRODUCTS.filter(product => product.category === category)
  if (appId && selected) {
    const readingTracker = selected.id === 'reading-tracker'
    const features = [...selected.free.map((feature, index) => (lang === 'hi' ? selected.freeHi?.[index] ?? feature : feature)), ...selected.pro]
    return <section className="section suite-page" aria-labelledby="suite-page-title"><div className="container">
      <a className="suite-back" href="#/apps">← {t('All apps', 'सभी ऐप')}</a>
      <div className="suite-detail-head"><p className="eyebrow">CENSORISLABS APP SUITE · {lang === 'hi' && selected.kindHi ? selected.kindHi : selected.kind}</p><span className="suite-card__badge">{t('Free · every feature included', 'मुफ़्त · हर सुविधा शामिल')}</span></div>
      <h1 className="suite-page-title" id="suite-page-title">{selected.name}</h1><p className="suite-lede">{lang === 'hi' && selected.descriptionHi ? selected.descriptionHi : selected.description}</p>
      <div className="suite-feature-columns suite-feature-columns--free-only">
        <article className="suite-feature-card"><p className="eyebrow">{t('EVERYTHING IS INCLUDED', 'सब कुछ शामिल है')}</p><h2>{t('No subscription, no account, no lockouts', 'कोई सदस्यता, खाता या लॉकआउट नहीं')}</h2><ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul><p className="suite-checkout-note">{lang === 'hi' ? `${selected.name} की हर सुविधा हमेशा मुफ़्त है। ऐप में कहीं कोई Pro टियर, अपग्रेड, ट्रायल या भुगतान नहीं है।` : `Every feature in ${selected.name} is free forever. There is no Pro tier, upgrade, trial, or payment anywhere in the app.`}</p></article>
      </div>
      {readingTracker && <div className="suite-download-card"><div><p className="eyebrow">{t('OPEN IN YOUR BROWSER', 'ब्राउज़र में खोलें')}</p><h2>{t('Use Reading Tracker', 'Reading Tracker इस्तेमाल करें')}</h2><p>{t('Your books and notes stay in this browser on this device.', 'आपकी किताबें और नोट्स इसी डिवाइस के इस ब्राउज़र में रहते हैं।')}</p></div><div className="suite-downloads"><a className="btn btn--outline" href="/reading-tracker/">{t('Open Reading Tracker', 'Reading Tracker खोलें')}</a></div></div>}
      <Downloads appId={selected.id} />
      <AppDemo appId={selected.id} />
      <InstallWarning androidOnly={readingTracker} />
      <InstallAssistant appId={selected.id} appName={selected.name} androidOnly={readingTracker} />
    </div></section>
  }

  return <section className="section suite-directory" id="apps" aria-labelledby="suite-title"><div className="container"><div className="suite-directory__head"><div><p className="eyebrow">The CensorisLabs app suite</p><h2 className="section-title" id="suite-title">{t('Useful tools, built to stay yours', 'काम के औज़ार, जो आपके ही रहें')}</h2></div><p className="suite-lede">{t('Every app is free, with every feature included. No subscriptions, upgrades, accounts, or trials. The site publishes verified Windows and Android installers from the release pipeline as soon as they are available.', 'हर ऐप मुफ़्त है, हर सुविधा के साथ। कोई सदस्यता, अपग्रेड, खाता या ट्रायल नहीं। रिलीज़ पाइपलाइन से सत्यापित Windows और Android इंस्टॉलर उपलब्ध होते ही यहाँ दिखते हैं।')}</p></div>
    <div className="bp-release-filters" role="group" aria-label={t('Filter apps by category', 'श्रेणी से ऐप छाँटें')}>
      {CATEGORIES.map(([value, english, hindi]) => (
        <button key={value} type="button" className={`bp-btn ${category === value ? 'bp-btn--solid' : ''}`} aria-pressed={category === value} onClick={() => setCategory(value)}>{t(english, hindi)}</button>
      ))}
    </div>
    <div className="suite-grid">{listed.map(product => <ProductCard key={product.id} product={product} />)}</div>
    <p className="suite-checkout-note">{t('Installers are published from versioned GitHub releases and only shown here when the asset exists and is under 100 MB. Windows or Android may show an “unknown publisher” warning the first time you install; each app page explains why and how to continue.', 'इंस्टॉलर वर्ज़न वाली GitHub रिलीज़ से प्रकाशित होते हैं और यहाँ सिर्फ़ तब दिखते हैं जब एसेट मौजूद हो और 100 MB से कम हो। पहली बार इंस्टॉल पर Windows या Android “unknown publisher” चेतावनी दिखा सकता है; हर ऐप पेज बताता है कि क्यों और आगे कैसे बढ़ें।')}</p></div></section>
}
