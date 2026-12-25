import saved from './repos.json'

export const account = 'RIP-Skillan'
export type Repo = typeof saved[number]
const api = 'https://api.github.com/users/' + account + '/repos?sort=pushed&per_page=100'
const key = 'portfolio.repos.' + account
const ttl = 60*60*1000

// Validate cached and remote data identically. Construct links from names only.
export function parseRepos(input: unknown): Repo[] {
  if (!Array.isArray(input)) return []
  return input.filter(item =>
    item && !item.fork && !item.archived && !item.private &&
    typeof item.name === 'string' && /^[a-zA-Z0-9._-]{1,100}$/.test(item.name) &&
    !/^\.{1,2}$/.test(item.name) && !/night[\W_]*shift/i.test(item.name) &&
    (item.language === null || typeof item.language === 'string') &&
    typeof item.pushed_at === 'string' && Number.isFinite(Date.parse(item.pushed_at))
  ).map(({ name, language, pushed_at }) => ({ name, language, pushed_at }))
}

export async function loadRepos(render: (data: Repo[], label: string) => void, signal: AbortSignal) {
  let initial = parseRepos(saved)
  let fresh = false
  try {
    const cache = JSON.parse(localStorage.getItem(key) ?? 'null')
    const rows = parseRepos(cache?.rows)
    if (rows.length) {
      initial = rows
      fresh = Date.now() - cache.time < ttl
    }
  } catch { /* Blocked storage and corrupt caches both use the bundled list. */ }
  render(initial, fresh ? 'Recently updated' : 'Checking for updates…')
  if (fresh) return
  const abort = new AbortController()
  const timeout = setTimeout(() => abort.abort(), 15000)
  signal.addEventListener('abort', () => abort.abort(), { once: true })
  try {
    const response = await fetch(api, {
      signal: abort.signal, headers: { Accept: 'application/vnd.github+json' },
      credentials: 'omit', referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw Error('GitHub unavailable')
    const result: unknown = await response.json()
    if (!Array.isArray(result)) throw Error('Unexpected data')
    const rows = parseRepos(result)
    if (signal.aborted) return
    render(rows, 'Updated from GitHub')
    try { localStorage.setItem(key, JSON.stringify({time: Date.now(), rows})) } catch {}
  } catch {
    if (!signal.aborted) render(initial, 'Showing saved projects')
  } finally {
    clearTimeout(timeout)
  }
}
