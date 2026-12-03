import { useEffect, useState } from 'react'

import { PRODUCTS } from '../data/products'

type Asset = { name: string; size: number; updated_at: string }
type Release = { tag_name: string; published_at: string; assets: Asset[] }

export default function ReleaseStatus() {
  const [releases, setReleases] = useState<Release[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('https://api.github.com/repos/CensorisLabs/censorislabs-landing/releases?per_page=100', { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.json() as Promise<Release[]> })
      .then(data => { if (alive) setReleases(Array.isArray(data) ? data : []) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  const latest = (appId: string, platform: 'windows' | 'android') => {
    const suffix = `${appId}-${platform}.${platform === 'windows' ? 'exe' : 'apk'}`
    for (const release of releases ?? []) {
      const asset = release.assets?.find(item => item.name.toLowerCase() === suffix)
      if (asset) return { release, asset }
    }
    return null
  }

  return (
    <section className="section suite-page" aria-labelledby="status-title">
      <div className="container">
        <a className="suite-back" href="#/apps">← All apps</a>
        <p className="eyebrow">RELEASE STATUS · VERIFIED ARTIFACTS</p>
        <h1 className="suite-page-title" id="status-title">What is actually published.</h1>
        <p className="suite-lede">Live from the public GitHub release API. An app without a matching asset is shown as not published — never as a dead download button.</p>

        {failed && <p className="bp-status__error">The release API is unreachable right now. Status is unknown; check GitHub directly.</p>}
        {!releases && !failed && <p className="bp-status__loading">Reading release metadata…</p>}

        {releases && (
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label="Release status by app">
              <thead><tr><th>APP</th><th>WINDOWS</th><th>ANDROID</th><th>LATEST</th><th>BUILT</th><th>STATUS</th></tr></thead>
              <tbody>
                {PRODUCTS.map(product => {
                  const win = latest(product.id, 'windows')
                  const android = latest(product.id, 'android')
                  const newest = win && android
                    ? (new Date(win.release.published_at) > new Date(android.release.published_at) ? win : android)
                    : win ?? android
                  const date = newest ? new Date(newest.asset.updated_at || newest.release.published_at).toLocaleDateString() : '—'
                  return (
                    <tr key={product.id}>
                      <td className="bp-table__name">{product.name}</td>
                      <td>{win ? win.release.tag_name : '—'}</td>
                      <td>{android ? android.release.tag_name : '—'}</td>
                      <td>{newest ? newest.release.tag_name : '—'}</td>
                      <td>{date}</td>
                      <td>{newest ? 'PUBLISHED' : product.id === 'reading-tracker' ? 'WEB ONLY' : 'NOT PUBLISHED'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="bp-status__notes">
          <p className="bp-eyebrow">KNOWN ISSUES</p>
          <p>No crash or data-loss reports are currently tracked on this page. Installer warnings are expected for a new publisher and are explained on each app page.</p>
          <p className="suite-checkout-note">Status reflects release assets, not whether a build has been manually tested on every device.</p>
        </div>
      </div>
    </section>
  )
}
