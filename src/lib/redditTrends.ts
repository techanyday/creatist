export const trendCategories = [
  {
    id: 'entertainment',
    label: 'Entertainment',
    subreddits: ['movies', 'television', 'popculturechat', 'music'],
  },
  {
    id: 'sports',
    label: 'Sports',
    subreddits: ['sports', 'soccer', 'nba', 'nfl'],
  },
  {
    id: 'tech',
    label: 'Tech',
    subreddits: ['technology', 'programming', 'gadgets', 'artificial'],
  },
  {
    id: 'lifestyle',
    label: 'Lifestyle',
    subreddits: ['lifeprotips', 'selfimprovement', 'fitness', 'productivity'],
  },
  {
    id: 'business',
    label: 'Business',
    subreddits: ['business', 'entrepreneur', 'marketing', 'economy'],
  },
] as const

export type TrendCategoryId = (typeof trendCategories)[number]['id']

const SEXUAL_RE = /(sex|porn|onlyfans|nsfw|nude|fetish)/i
const VIOLENCE_RE = /(killed|murder|shooting|stab|blood|dead|suicide|rape|assault|torture)/i
const MEDICAL_RE = /(testicular|cancer|tumor|amputation|gore)/i
const WAR_TERROR_RE = /(bombing|terror|isis)/i
const DRUGS_RE = /(cocaine|meth|heroin|fentanyl)/i
const PROFANITY_RE = /(fuck|shit|bitch|cunt)/i

export function getDailySeed(date: Date = new Date()): number {
  const y = date.getUTCFullYear()
  const m = date.getUTCMonth() + 1
  const d = date.getUTCDate()
  return y * 10000 + m * 100 + d
}

export function todayISO(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let x = Math.imul(t ^ (t >>> 15), 1 | t)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

export function seededShuffle<T>(list: T[], seed: number): T[] {
  const rng = mulberry32(seed)
  const a = list.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}

function hashStringToInt(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function uniqueKeepOrderCaseInsensitive(items: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const it of items) {
    const trimmed = it.trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
  }
  return out
}

export function isBrandSafeTitle(title: string): boolean {
  const t = title.trim()
  if (!t) return false
  if (t.length > 120) return false
  if (SEXUAL_RE.test(t)) return false
  if (VIOLENCE_RE.test(t)) return false
  if (MEDICAL_RE.test(t)) return false
  if (WAR_TERROR_RE.test(t)) return false
  if (DRUGS_RE.test(t)) return false
  if (PROFANITY_RE.test(t)) return false
  return true
}

export function titleToSpark(title: string): string {
  const t = title.trim().replace(/\s+/g, ' ')
  const templates = [
    (x: string) => `What creators can learn from: ${x}`,
    (x: string) => `The bigger story behind: ${x}`,
    (x: string) => `3 angles to post about: ${x}`,
    (x: string) => `Explain this in simple terms: ${x}`,
    (x: string) => `A quick creator-friendly breakdown: ${x}`,
  ]

  const idx = hashStringToInt(t) % templates.length
  return templates[idx](t)
}

async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
  const controller = new AbortController()
  const id = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    })
  } finally {
    window.clearTimeout(id)
  }
}

function getCategory(categoryId: string) {
  return trendCategories.find((c) => c.id === categoryId)
}

function getCacheKey(categoryId: string, date: Date = new Date()): string {
  return `trend_reddit_${getDailySeed(date)}_${categoryId}`
}

function readCache(categoryId: string, date: Date = new Date()): string[] | null {
  try {
    const raw = localStorage.getItem(getCacheKey(categoryId, date))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return null
    const list = parsed.filter((t) => typeof t === 'string') as string[]
    return list
  } catch {
    return null
  }
}

function writeCache(categoryId: string, titles: string[], date: Date = new Date()): void {
  try {
    localStorage.setItem(getCacheKey(categoryId, date), JSON.stringify(titles))
  } catch {
    // ignore
  }
}

export async function fetchCategoryTrends(categoryId: string): Promise<string[]> {
  const cat = getCategory(categoryId)
  if (!cat) throw new Error('Unknown category')

  const cached = readCache(categoryId)
  if (cached && cached.length) return cached

  const timeoutMs = 7000
  const tasks = cat.subreddits.map((sub) =>
    fetchWithTimeout(`https://www.reddit.com/r/${sub}/hot.json?limit=20`, timeoutMs)
      .then(async (resp) => {
        if (!resp.ok) throw new Error('Bad response')
        const json = (await resp.json()) as {
          data?: {
            children?: Array<{
              data?: {
                title?: string
                over_18?: boolean
                stickied?: boolean
              }
            }>
          }
        }

        const children = json?.data?.children ?? []
        const titles = children
          .map((c) => c?.data)
          .filter(Boolean)
          .filter((d) => !d?.over_18)
          .filter((d) => !d?.stickied)
          .map((d) => (d?.title ?? '').trim())

        return titles
      })
      .catch(() => [] as string[]),
  )

  const settled = await Promise.allSettled(tasks)
  const combined = settled
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => (r as PromiseFulfilledResult<string[]>).value)

  const filtered = uniqueKeepOrderCaseInsensitive(combined).filter(isBrandSafeTitle)

  if (!filtered.length) throw new Error('No trends')

  // Cache a capped list (used for deterministic daily picks + shuffle variants)
  const capped = filtered.slice(0, 60)
  writeCache(categoryId, capped)
  return capped
}

export async function fetchCategoryTrendsForce(categoryId: string): Promise<string[]> {
  try {
    localStorage.removeItem(getCacheKey(categoryId))
  } catch {
    // ignore
  }
  return fetchCategoryTrends(categoryId)
}

export function deriveDailyCategorySparks(
  categoryId: string,
  titles: string[],
  variantIndex: number,
  date: Date = new Date(),
): string[] {
  const baseSeed = (getDailySeed(date) + hashStringToInt(categoryId)) >>> 0
  const seedVariant = (baseSeed + (variantIndex % 3) * 101) >>> 0

  const sparks = uniqueKeepOrderCaseInsensitive(titles)
    .filter(isBrandSafeTitle)
    .map(titleToSpark)

  const shuffled = seededShuffle(sparks, seedVariant)
  return shuffled.slice(0, 10)
}
