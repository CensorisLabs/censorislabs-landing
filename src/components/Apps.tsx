import { useEffect, useState } from 'react'

import { PRODUCTS, type Product } from '../data/products'

type ReleaseAsset = { name: string; size: number; browser_download_url: string }
type Release = { tag_name: string; assets: ReleaseAsset[] }

const MAX_DOWNLOAD_BYTES = 100 * 1024 * 1024

function ProductCard({ product }: { product: Product }) {
  return <article className="suite-card"><div className="suite-card__top"><span className="suite-card__kind">{product.kind}</span><span className="suite-card__badge">Free · every feature included</span></div><h3>{product.name}</h3><p>{product.description}</p><a className="suite-card__link" href={`#/apps/${product.id}`}>View app and downloads <span aria-hidden="true">↗</span></a></article>
}
function useReleases(appId?: string) {
  const [releases, setReleases] = useState<Release[]>([])
  const [tag, setTag] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'empty' | 'error'>('idle')
  useEffect(() => {
    if (!appId) return
    let alive = true
    setState('loading')
    fetch('https://api.github.com/repos/CensorisLabs/censorislabs-landing/releases', { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => { if (!response.ok) throw new Error(`Release lookup returned ${response.status}`); return response.json() as Promise<Release[]> })
      .then(data => { if (alive) { const list = Array.isArray(data) ? data : []; setReleases(list); setTag(list[0]?.tag_name || ''); setState(list.length ? 'ready' : 'empty') } })
      .catch(() => { if (alive) setState('error') })
    return () => { alive = false }
  }, [appId])
  return { releases, tag, state }
}

function Downloads({ appId }: { appId: string }) {
  const { releases, tag, state } = useReleases(appId)
  const readingTracker = appId === 'reading-tracker'
  const readingTrackerApk = 'https://github.com/CensorisLabs/censorislabs-landing/releases/latest/download/reading-tracker-android.apk'
  const directApk = `https://github.com/CensorisLabs/censorislabs-landing/releases/latest/download/${appId}-android.apk`
  const valid = (item?: ReleaseAsset) => !!item && item.size > 0 && item.size <= MAX_DOWNLOAD_BYTES
  const assetFor = (release: Release, platform: 'windows' | 'android') =>
    release.assets?.find(item => item.name.toLowerCase() === `${appId}-${platform}.${platform === 'windows' ? 'exe' : 'apk'}`)
  const versions = releases
    .map(release => ({ tag: release.tag_name, windows: assetFor(release, 'windows'), android: assetFor(release, 'android') }))
    .filter(v => v.windows || v.android)
  const latestWindows = versions[0]?.windows
  const latestAndroid = versions[0]?.android
  const status = readingTracker
    ? (valid(latestAndroid) ? `Signed Android APK available · ${tag}.` : 'Signed Android APK available to download below.')
    : state === 'loading' ? 'Checking releases…'
    : state === 'ready' && versions.length ? `Latest release ${tag} · ${versions.length} version${versions.length === 1 ? '' : 's'} published.`
    : state === 'ready' && releases.length ? 'No matching installer has been published for this app yet.'
    : state === 'error' ? 'The release service is unavailable; try again later.'
    : 'No installer has been published yet. Downloads activate after a successful release build.'
  return <div className="suite-download-card"><div><p className="eyebrow">{readingTracker ? 'ANDROID' : 'WINDOWS + ANDROID'}</p><h2>App downloads</h2><p>{status}</p></div>
    <div className="suite-downloads">
      {readingTracker && (valid(latestAndroid)
        ? <a className="btn btn--outline" href={latestAndroid!.browser_download_url} rel="noreferrer">Android (.apk) · {(latestAndroid!.size / 1024 / 1024).toFixed(1)} MB</a>
        : <a className="btn btn--outline" href={readingTrackerApk} rel="noreferrer">Android (.apk)</a>)}
      {!readingTracker && versions.length > 0 && versions.map(v => (
        <div key={v.tag} className="suite-version">
          <span className="suite-version__tag">{v.tag}</span>
          {v.windows && valid(v.windows) && <a className="btn btn--outline" href={v.windows.browser_download_url} rel="noreferrer">Windows (.exe) · {(v.windows.size / 1024 / 1024).toFixed(1)} MB</a>}
          {v.android && valid(v.android) && <a className="btn btn--outline" href={v.android.browser_download_url} rel="noreferrer">Android (.apk) · {(v.android.size / 1024 / 1024).toFixed(1)} MB</a>}
          {v.windows && !valid(v.windows) && <button className="btn btn--outline" type="button" disabled>Windows (.exe)</button>}
          {v.android && !valid(v.android) && <button className="btn btn--outline" type="button" disabled>Android (.apk)</button>}
        </div>
      ))}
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
  return <aside className="suite-warning" aria-labelledby="install-warning-title">
    <p className="eyebrow">BEFORE YOU INSTALL</p>
    <h2 id="install-warning-title">Why does my device show a warning?</h2>
    <p className="suite-warning__lede">These warnings do not mean the app was flagged as harmful. They appear because CensorisLabs installers are downloaded directly from GitHub releases instead of the Microsoft Store or Google Play, and our publisher identity is new, so Windows and Android do not recognise it yet. Your device shows the same prompt for any installer it has not seen enough of.</p>
    <div className="suite-feature-columns">
      {!androidOnly && <article className="suite-feature-card">
        <p className="eyebrow">WINDOWS</p>
        <h3>“Windows protected your PC”</h3>
        <p>SmartScreen shows this for installers from publishers it has no history with. The Windows installer is not signed with a paid code-signing certificate yet, so the publisher is listed as unknown.</p>
        <ol>
          <li>Click <b>More info</b> on the blue screen.</li>
          <li>Check that the file name matches the app you downloaded.</li>
          <li>Click <b>Run anyway</b>.</li>
        </ol>
      </article>}
      <article className="suite-feature-card">
        <p className="eyebrow">ANDROID</p>
        <h3>Unknown apps and Play Protect</h3>
        <p>Android warns about any APK that does not come from Google Play. The APK is signed with the CensorisLabs release key, but Play Protect has not seen it before.</p>
        <ol>
          <li>If your browser says the file may be harmful, choose <b>Download anyway</b> or <b>Keep</b>.</li>
          <li>When asked, allow your browser or file manager to <b>Install unknown apps</b>. You can turn this off again afterwards.</li>
          <li>If Play Protect calls the app unrecognised, tap <b>More details</b>, then <b>Install anyway</b>.</li>
        </ol>
      </article>
    </div>
    <p className="suite-checkout-note">Only install files downloaded from this page or the official CensorisLabs GitHub releases. If an installer came from anywhere else, do not run it. Exact wording differs slightly between Windows and Android versions.</p>
  </aside>
}

export default function Apps({ appId }: { appId?: string }) {
  const selected = PRODUCTS.find(product => product.id === appId)
  if (appId && selected) {
    const readingTracker = selected.id === 'reading-tracker'
    const features = [...selected.free, ...selected.pro]
    return <section className="section suite-page" aria-labelledby="suite-page-title"><div className="container">
      <a className="suite-back" href="#/apps">← All apps</a>
      <div className="suite-detail-head"><p className="eyebrow">CENSORISLABS APP SUITE · {selected.kind}</p><span className="suite-card__badge">Free · every feature included</span></div>
      <h1 className="suite-page-title" id="suite-page-title">{selected.name}</h1><p className="suite-lede">{selected.description}</p>
      <div className="suite-feature-columns suite-feature-columns--free-only">
        <article className="suite-feature-card"><p className="eyebrow">EVERYTHING IS INCLUDED</p><h2>No subscription, no account, no lockouts</h2><ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul><p className="suite-checkout-note">Every feature in {selected.name} is free forever. There is no Pro tier, upgrade, trial, or payment anywhere in the app.</p></article>
      </div>
      {readingTracker && <div className="suite-download-card"><div><p className="eyebrow">OPEN IN YOUR BROWSER</p><h2>Use Reading Tracker</h2><p>Your books and notes stay in this browser on this device.</p></div><div className="suite-downloads"><a className="btn btn--outline" href="/reading-tracker/">Open Reading Tracker</a></div></div>}
      <Downloads appId={selected.id} /><InstallWarning androidOnly={readingTracker} />
    </div></section>
  }

  return <section className="section suite-directory" id="apps" aria-labelledby="suite-title"><div className="container"><div className="suite-directory__head"><div><p className="eyebrow">The CensorisLabs app suite</p><h2 className="section-title" id="suite-title">Useful tools, built to stay yours</h2></div><p className="suite-lede">Every app is free, with every feature included. No subscriptions, upgrades, accounts, or trials. The site publishes verified Windows and Android installers from the release pipeline as soon as they are available.</p></div><div className="suite-grid">{PRODUCTS.map(product => <ProductCard key={product.id} product={product} />)}</div><p className="suite-checkout-note">Installers are published from versioned GitHub releases and only shown here when the asset exists and is under 100 MB. Windows or Android may show an “unknown publisher” warning the first time you install; each app page explains why and how to continue.</p></div></section>
}
