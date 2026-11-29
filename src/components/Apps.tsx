import { useEffect, useState } from 'react'

import { PRODUCTS, type Product } from '../data/products'

export { PRODUCTS } from '../data/products'

type ReleaseAsset = { name: string; size: number; browser_download_url: string }
type Release = { tag_name: string; assets: ReleaseAsset[]; body?: string; published_at?: string }

const MAX_DOWNLOAD_BYTES = 100 * 1024 * 1024

// Every app publishes a browser edition at /<app>/, built from the same bundle
// the desktop and Android packages use. It is the whole app in a tab: no
// installer, no account, and it keeps working offline once loaded.
const BROWSER_EDITIONS: Record<string, string> = Object.fromEntries(
  PRODUCTS.map((product) => [product.id, `/${product.id}/`]),
)

function ProductCard({ product }: { product: Product }) {
  return <article className="suite-card"><div className="suite-card__top"><span className="suite-card__kind">{product.kind}</span><span className="suite-card__badge">Free · every feature included</span></div><h3>{product.name}</h3><p>{product.description}</p><a className="suite-card__link" href={`/apps/${product.id}`}>View app and downloads <span aria-hidden="true">↗</span></a></article>
}
// Both the download card and the release notes mount on the same page; one
// shared request keeps that to a single read of the snapshot.
let releaseRequest: Promise<Release> | null = null
function loadRelease(): Promise<Release> {
  if (!releaseRequest) {
    // The build writes this snapshot from the latest GitHub release; visitors
    // never touch api.github.com, so a shared network's anonymous quota cannot
    // turn every download button into an error state.
    releaseRequest = fetch('/releases.json', { cache: 'no-cache' }).then((response) => {
      if (!response.ok) throw new Error(`Release snapshot returned ${response.status}`)
      return response.json() as Promise<Release>
    }).catch((error) => {
      releaseRequest = null
      throw error
    })
  }
  return releaseRequest
}

function useRelease(appId?: string) {
  const [release, setRelease] = useState<ReleaseAsset[] | null>(null)
  const [tag, setTag] = useState('')
  const [notes, setNotes] = useState<{ body: string; published: string } | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'empty' | 'error'>('idle')
  useEffect(() => {
    if (!appId) return
    let alive = true
    setState('loading')
    loadRelease()
      .then(data => { if (alive) { setTag(data.tag_name || ''); setRelease(Array.isArray(data.assets) ? data.assets : []); setNotes({ body: data.body || '', published: data.published_at || '' }); setState(data.assets?.length ? 'ready' : 'empty') } })
      .catch(() => { if (alive) setState('error') })
    return () => { alive = false }
  }, [appId])
  return { release, tag, notes, state }
}

function ReleaseNotes({ appId }: { appId: string }) {
  const { notes, tag, state } = useRelease(appId)
  if (state !== 'ready' || !notes?.body) return null
  const when = notes.published ? new Date(notes.published).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
  return <section className="suite-release-notes" aria-labelledby="release-notes-title">
    <p className="eyebrow">LATEST SUITE RELEASE {tag ? `· ${tag}` : ''}</p>
    <h2 id="release-notes-title">What&rsquo;s new in the suite</h2>
    <p className="suite-release-date">{when}</p>
    <p className="suite-release-body">{notes.body.slice(0, 1200)}</p>
    <a className="suite-back" href="https://github.com/CensorisLabs/censorislabs-landing/releases" rel="noreferrer">Full release history →</a>
  </section>
}

function Downloads({ appId }: { appId: string }) {
  const { release, tag, state } = useRelease(appId)
  // Direct release paths keep the download visible even when the release
  // snapshot is unavailable on the visitor's network.
  const extension = (platform: 'windows' | 'android') => (platform === 'windows' ? 'exe' : 'apk')
  const direct = (platform: 'windows' | 'android') => `https://github.com/CensorisLabs/censorislabs-landing/releases/latest/download/${appId}-${platform}.${extension(platform)}`
  const asset = (platform: 'windows' | 'android') => release?.find(item => item.name.toLowerCase() === `${appId}-${platform}.${extension(platform)}`)
  const windows = asset('windows'), android = asset('android')
  const matchingAssets = release?.filter(item => (['windows', 'android'] as const).some(platform => item.name.toLowerCase() === `${appId}-${platform}.${extension(platform)}`)) || []
  const valid = (item?: ReleaseAsset) => item && item.size > 0 && item.size <= MAX_DOWNLOAD_BYTES
  const link = (item: ReleaseAsset | undefined, label: string, fallback?: string) => valid(item)
    ? <a className="btn btn--outline" href={item!.browser_download_url} rel="noreferrer">{label} · {(item!.size / 1024 / 1024).toFixed(1)} MB</a>
    // A direct release path is offered only when the snapshot lookup failed, so a
    // genuinely missing installer still shows as unavailable instead of a 404.
    : fallback && (state === 'error' || state === 'idle') ? <a className="btn btn--outline" href={fallback} rel="noreferrer">{label}</a>
    : <button className="btn btn--outline" type="button" disabled>{label}</button>
  // Name only the installers that really exist, so a release that ships one
  // platform does not read as if both were waiting to be downloaded.
  const available = [valid(windows) ? 'Windows' : '', valid(android) ? 'Android' : ''].filter(Boolean)
  const status = state === 'loading' ? 'Checking the latest release…'
    : state === 'ready' && available.length ? `Latest release ${tag} · ${available.join(' and ')} ${available.length > 1 ? 'installers are' : 'installer is'} under 100 MB.`
      : state === 'ready' && matchingAssets.length ? 'A matching installer exists but exceeds the 100 MB download limit.'
        : state === 'ready' && release?.length ? 'No matching installer has been published for this app yet.'
        : state === 'error' ? 'The release service is unavailable; try again later.'
          : 'No installer has been published yet. Downloads activate after a successful release build.'
  return <div className="suite-download-card"><div><p className="eyebrow">WINDOWS + ANDROID</p><h2>App downloads</h2><p>{status}</p></div><div className="suite-downloads">{link(windows, 'Windows (.exe)')}{link(android, 'Android (.apk)', direct('android'))}</div></div>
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
    <p className="suite-security-note">Only install files downloaded from this page or the official CensorisLabs GitHub releases. If an installer came from anywhere else, do not run it. Exact wording differs slightly between Windows and Android versions.</p>
  </aside>
}

export default function Apps({ appId, asPage }: { appId?: string; asPage?: boolean }) {
  const selected = PRODUCTS.find(product => product.id === appId)
  if (appId && selected) {
    // These apps also run in the browser, so their page offers that before the
    // installers: no download needed to try every feature.
    const webApp = BROWSER_EDITIONS[selected.id]
    const features = selected.free
    return <section className="section suite-page" aria-labelledby="suite-page-title"><div className="container">
      <a className="suite-back" href="/apps">← All apps</a>
      <div className="suite-detail-head"><p className="eyebrow">CENSORISLABS APP SUITE · {selected.kind}</p><span className="suite-card__badge">Free · every feature included</span></div>
      <h1 className="suite-page-title" id="suite-page-title">{selected.name}</h1><p className="suite-lede">{selected.description}</p>
      <div className="suite-feature-columns suite-feature-columns--free-only">
        <article className="suite-feature-card"><p className="eyebrow">EVERYTHING IS INCLUDED</p><h2>No subscription, no account, no lockouts</h2><ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul><p className="suite-security-note">Every feature in {selected.name} is free forever. There is no Pro tier, upgrade, trial, or payment anywhere in the app.</p></article>
      </div>
      {webApp && <div className="suite-download-card suite-web-edition"><div><p className="eyebrow">OPEN IN YOUR BROWSER</p><h2>Use {selected.name}</h2><p>Everything runs in this browser on this device, with no account and no install.</p></div><div className="suite-downloads"><a className="btn btn--outline" href={webApp}>Open {selected.name}</a></div></div>}
      <Downloads appId={selected.id} /><ReleaseNotes appId={selected.id} /><InstallWarning />
    </div></section>
  }

  return <section className="section suite-directory" id="apps" aria-labelledby="suite-title"><div className="container"><div className="suite-directory__head"><div><p className="eyebrow">The CensorisLabs app suite</p>{asPage ? <h1 className="section-title" id="suite-title">Useful tools, built to stay yours</h1> : <h2 className="section-title" id="suite-title">Useful tools, built to stay yours</h2>}</div><p className="suite-lede">Every app is free, with every feature included. No subscriptions, upgrades, accounts, or trials. The site publishes verified Windows and Android installers from the release pipeline as soon as they are available.</p></div><div className="suite-grid">{PRODUCTS.map(product => <ProductCard key={product.id} product={product} />)}</div><p className="suite-security-note">Installers are published from versioned GitHub releases and only shown here when the asset exists and is under 100 MB. Windows or Android may show an “unknown publisher” warning the first time you install; each app page explains why and how to continue.</p></div></section>
}
