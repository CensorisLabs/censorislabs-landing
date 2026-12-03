import { useEffect, useState } from 'react'

import { PRODUCTS } from '../data/products'
import { findAsset, getReleases, type Release } from '../lib/releases'

export default function ReleaseStatus() {
  const [releases, setReleases] = useState<Release[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [updated, setUpdated] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [filter, setFilter] = useState<'all' | 'published' | 'missing'>('all')

  const load = async (force: boolean) => {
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
  }

  useEffect(() => {
    let alive = true
    getReleases()
      .then(data => { if (alive) { setReleases(data); setUpdated(Date.now()) } })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  const latest = (appId: string, platform: 'windows' | 'android') => findAsset(releases ?? [], appId, platform)

  const rows = PRODUCTS.map(product => {
    const win = latest(product.id, 'windows')
    const android = latest(product.id, 'android')
    const newest = win && android
      ? (new Date(win.release.published_at ?? 0) > new Date(android.release.published_at ?? 0) ? win : android)
      : win ?? android
    const date = newest ? new Date(newest.asset.updated_at || newest.release.published_at || 0).toLocaleDateString() : '—'
    const status = newest ? 'PUBLISHED' : product.id === 'reading-tracker' ? 'WEB ONLY' : 'NOT PUBLISHED'
    return {
      name: product.name,
      windows: win?.release.tag_name ?? '—',
      android: android?.release.tag_name ?? '—',
      latest: newest?.release.tag_name ?? '—',
      built: date,
      status,
      downloads: (win?.asset.download_count ?? 0) + (android?.asset.download_count ?? 0),
    }
  })

  const filteredRows = rows.filter(row => filter === 'all' || (filter === 'published' ? row.status !== 'NOT PUBLISHED' : row.status === 'NOT PUBLISHED'))

  const exportCsv = () => {
    const escape = (value: string) => `"${value.replaceAll('"', '""')}"`
    const lines = [
      ['App', 'Windows', 'Android', 'Latest', 'Built', 'Status', 'Downloads'],
      ...rows.map(row => [row.name, row.windows, row.android, row.latest, row.built, row.status, String(row.downloads)]),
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
        <a className="suite-back" href="#/apps">← All apps</a>
        <p className="eyebrow">RELEASE STATUS · VERIFIED ARTIFACTS</p>
        <h1 className="suite-page-title" id="status-title">What is actually published.</h1>
        <p className="suite-lede">Live from the public GitHub release API. An app without a matching asset is shown as not published — never as a dead download button.</p>

        <div className="bp-release-tools">
          <p>{updated ? `Updated ${new Date(updated).toLocaleTimeString()}. Cached for five minutes.` : 'Reading release metadata…'}</p>
          <div>
            <button type="button" className="bp-btn" onClick={() => load(true)} disabled={refreshing}>{refreshing ? 'REFRESHING…' : 'REFRESH NOW'}</button>
            <button type="button" className="bp-btn" onClick={exportCsv} disabled={!releases || !rows.length}>EXPORT CSV</button>
          </div>
          <div className="bp-release-filters" role="group" aria-label="Filter release rows">
            {([['all', 'ALL'], ['published', 'PUBLISHED'], ['missing', 'MISSING']] as const).map(([value, label]) => (
              <button key={value} type="button" className={`bp-btn ${filter === value ? 'bp-btn--solid' : ''}`} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>
            ))}
          </div>
        </div>

        {failed && <p className="bp-status__error">The release API is unreachable right now. Status is unknown; check GitHub directly.</p>}
        {!releases && !failed && <p className="bp-status__loading">Reading release metadata…</p>}

        {releases && (
          <div className="bp-table-wrap">
            <table className="bp-table" aria-label="Release status by app">
              <thead><tr><th>APP</th><th>WINDOWS</th><th>ANDROID</th><th>LATEST</th><th>BUILT</th><th>STATUS</th><th>DOWNLOADS</th></tr></thead>
              <tbody>
                {filteredRows.length === 0 && <tr><td colSpan={7}>No apps match this filter.</td></tr>}
                {filteredRows.map(row => (
                  <tr key={row.name}>
                    <td className="bp-table__name">{row.name}</td>
                    <td>{row.windows}</td>
                    <td>{row.android}</td>
                    <td>{row.latest}</td>
                    <td>{row.built}</td>
                    <td>{row.status}</td>
                    <td>{row.downloads ? row.downloads.toLocaleString() : '—'}</td>
                  </tr>
                ))}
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
