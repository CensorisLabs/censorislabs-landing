export type ReleaseAsset = {
  name: string
  size: number
  browser_download_url: string
  digest?: string
  updated_at?: string
  download_count?: number
}

export type Release = {
  tag_name: string
  assets: ReleaseAsset[]
  body?: string
  published_at?: string
}

const ENDPOINT = 'https://api.github.com/repos/CensorisLabs/censorislabs-landing/releases?per_page=40'
const KEY = 'censorislabs-releases-cache-v2'
const TTL = 5 * 60 * 1000

let memory: { at: number; data: Release[] } | null = null
let inflight: Promise<Release[]> | null = null

function readStored(): { at: number; data: Release[] } | null {
  try {
    sessionStorage.removeItem('censorislabs-releases-cache-v1')
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { at: number; data: Release[] }
    if (!Array.isArray(parsed.data)) return null
    return parsed
  } catch {
    return null
  }
}

export async function getReleases(force = false): Promise<Release[]> {
  const now = Date.now()
  if (!force) {
    if (memory && now - memory.at < TTL) return memory.data
    const stored = readStored()
    if (stored && now - stored.at < TTL) {
      memory = stored
      return stored.data
    }
  }

  if (inflight && !force) return inflight

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 12_000)

  inflight = fetch(ENDPOINT, { headers: { Accept: 'application/vnd.github+json' }, signal: controller.signal })
    .then(response => {
      if (!response.ok) throw new Error(`Release lookup returned ${response.status}`)
      return response.json() as Promise<Release[]>
    })
    .then(data => {
      const list = (Array.isArray(data) ? data : []).map(release => ({
        tag_name: release.tag_name,
        published_at: release.published_at,
        body: typeof release.body === 'string' ? release.body.slice(0, 12_000) : undefined,
        assets: Array.isArray(release.assets)
          ? release.assets.map(asset => ({
              name: asset.name,
              size: asset.size,
              browser_download_url: asset.browser_download_url,
              digest: asset.digest,
              updated_at: asset.updated_at,
              download_count: asset.download_count,
            }))
          : [],
      }))
      memory = { at: Date.now(), data: list }
      try {
        sessionStorage.setItem(KEY, JSON.stringify(memory))
      } catch {
        // Storage can be full or blocked; the in-memory cache still works.
      }
      return list
    })
    .finally(() => {
      clearTimeout(timeout)
      inflight = null
    })

  return inflight
}

export function findAsset(releases: Release[], appId: string, platform: 'windows' | 'android') {
  const suffix = `${appId}-${platform}.${platform === 'windows' ? 'exe' : 'apk'}`
  for (const release of releases) {
    const asset = release.assets?.find(item => item.name.toLowerCase() === suffix)
    if (asset) return { release, asset }
  }
  return null
}
