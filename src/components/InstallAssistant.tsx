import { useEffect, useState } from 'react'

type Asset = { name: string; digest?: string }
type Release = { tag_name: string; assets: Asset[] }

type Platform = 'windows' | 'android'

export default function InstallAssistant({ appId, appName, androidOnly = false }: { appId: string; appName: string; androidOnly?: boolean }) {
  const [platform, setPlatform] = useState<Platform>(androidOnly ? 'android' : 'windows')
  const [digest, setDigest] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('https://api.github.com/repos/CensorisLabs/censorislabs-landing/releases?per_page=20', { headers: { Accept: 'application/vnd.github+json' } })
      .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.json() as Promise<Release[]> })
      .then(data => {
        if (!alive) return
        const suffix = `${appId}-${platform}.${platform === 'windows' ? 'exe' : 'apk'}`
        for (const release of data) {
          const asset = release.assets?.find(item => item.name.toLowerCase() === suffix)
          if (asset?.digest) { setDigest(asset.digest); return }
        }
        setDigest('')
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
    ? [
        'Download the .exe from the version list on this page.',
        'Open the file. If “Windows protected your PC” appears, choose More info.',
        'Check the file name matches the version you chose, then choose Run anyway.',
        'Finish the installer. The app runs locally and does not ask for an account.',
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
          <p className="bp-eyebrow">INSTALL ASSISTANT · {appName.toUpperCase()}</p>
          <h2 id="install-title">Walk through it once.</h2>
        </div>
        <div className="bp-install__tabs" role="tablist" aria-label="Platform">
          {!androidOnly && <button type="button" role="tab" aria-selected={platform === 'windows'} className={platform === 'windows' ? 'bp-whatif__tab bp-whatif__tab--active' : 'bp-whatif__tab'} onClick={() => setPlatform('windows')}>WINDOWS</button>}
          <button type="button" role="tab" aria-selected={platform === 'android'} className={platform === 'android' ? 'bp-whatif__tab bp-whatif__tab--active' : 'bp-whatif__tab'} onClick={() => setPlatform('android')}>ANDROID</button>
        </div>
      </div>

      <ol className="bp-install__steps">
        {steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, '0')}</span>{step}</li>)}
      </ol>

      <div className="bp-install__hash">
        <p className="bp-eyebrow">SHA-256 CHECKSUM</p>
        <code>{digest || 'No checksum published for this asset yet.'}</code>
        <button type="button" className="bp-btn" onClick={copy} disabled={!digest}>{copied ? '[ COPIED ]' : '[ COPY HASH ]'}</button>
      </div>
      <p className="suite-checkout-note">A checksum proves the file matches the published asset. It does not prove the publisher is trustworthy. Only download from this page or the official GitHub releases.</p>
    </aside>
  )
}
