function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function yesterdayUTC(date: Date = new Date()): Date {
  const t = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  return new Date(t - 24 * 60 * 60 * 1000)
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController()
  const id = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
  } finally {
    window.clearTimeout(id)
  }
}

const WIKI_NAMESPACE_RE = /^(Category:|File:|Template:|Help:|Special:|Wikipedia:)/i
const WIKI_SENSITIVE_RE =
  /\b(Wars?|Conflicts?|Battles?|Invasions?|Revolutions?|Coups?|Army|Navy|Air\s+Force|Missiles?|Nuclear|Military)\b/i

export async function fetchWikipediaTopTitles(date: Date = new Date(), maxArticles: number = 200): Promise<string[]> {
  const d = yesterdayUTC(date)
  const yyyy = d.getUTCFullYear()
  const mm = pad2(d.getUTCMonth() + 1)
  const dd = pad2(d.getUTCDate())

  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/1/day/${yyyy}/${mm}/${dd}`

  const resp = await fetchWithTimeout(url, 7000)
  if (!resp.ok) throw new Error('wiki_failed')

  const json = (await resp.json()) as {
    items?: Array<{
      articles?: Array<{
        article?: string
      }>
    }>
  }

  const articles = json?.items?.[0]?.articles ?? []

  return articles
    .slice(0, Math.max(0, maxArticles))
    .map((a) => a?.article ?? '')
    .map((a) => a.replace(/_/g, ' ').trim())
    .filter((a) => !WIKI_NAMESPACE_RE.test(a))
    .filter((a) => a !== 'Main Page')
    .filter((a) => !WIKI_SENSITIVE_RE.test(a))
    .filter(Boolean)
}
