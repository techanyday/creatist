import { isBrandSafe } from './safety'
import { getDateKeyUTC } from './seed'

type CachePayload = {
  items: TrendItem[]
}

export type TrendScope = 'global' | 'continent'

export type TrendContinent =
  | 'africa'
  | 'europe'
  | 'asia'
  | 'north-america'
  | 'south-america'
  | 'oceania'

export type TrendCategory = 'all' | 'tech' | 'entertainment' | 'sports' | 'business' | 'health' | 'lifestyle'

export type TrendQuery = {
  scope?: TrendScope
  continent?: TrendContinent
  category?: TrendCategory
}

export type TrendItem = {
  id: string
  spark: string
  scope?: string
  continent?: string
}

const CACHE_VERSION = 4

function stripLegacySparkTemplates(input: string): string {
  const s = input.trim()
  if (!s) return s

  const prefixes: RegExp[] = [
    /^what\s+creator(?:s)?\s+can\s+learn\s+from\s*:\s*/i,
    /^the\s+bigger\s+story\s+behind\s*:\s*/i,
    /^3\s+angles\s+to\s+post\s+about\s*:\s*/i,
    /^explain\s+this\s+in\s+simple\s+terms\s*:\s*/i,
    /^why\s+this\s+matters\s*:\s*/i,
  ]

  let out = s
  for (const re of prefixes) out = out.replace(re, '')
  return out.trim()
}

function normalizeTrendQuery(q?: TrendQuery): Required<TrendQuery> {
  const scope = q?.scope === 'continent' ? 'continent' : 'global'
  const continent =
    scope === 'continent' && q?.continent
      ? q.continent
      : ('africa' as TrendContinent)
  const category = q?.category ? q.category : ('all' as TrendCategory)
  return { scope, continent, category }
}

function cacheKeyV2(dateKey: string, variantIndex: number, q?: TrendQuery): string {
  const nq = normalizeTrendQuery(q)
  const continentKey = nq.scope === 'continent' ? nq.continent : 'global'
  return `trend_sparks_v${CACHE_VERSION}_${dateKey}_${nq.scope}_${continentKey}_${nq.category}_v${variantIndex}`
}

function cacheKeyV1(dateKey: string, variantIndex: number): string {
  return `trend_sparks_${dateKey}_v${variantIndex}`
}

function cacheKeyV2Legacy(dateKey: string, variantIndex: number): string {
  return `trend_sparks_v${CACHE_VERSION}_${dateKey}_v${variantIndex}`
}

function parseCache(raw: string | null): TrendItem[] | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as CachePayload
    if (!parsed?.items || !Array.isArray(parsed.items)) return null

    const normalized = parsed.items
      .filter((i) => i && typeof i.id === 'string' && typeof i.spark === 'string')
      .map((i) => ({
        id: i.id,
        spark: stripLegacySparkTemplates(i.spark),
        scope: typeof (i as TrendItem).scope === 'string' ? (i as TrendItem).scope : undefined,
        continent: typeof (i as TrendItem).continent === 'string' ? (i as TrendItem).continent : undefined,
      }))
      .filter((i) => Boolean(i.spark))

    const safe = normalized.filter((i) => isBrandSafe(i.spark, { maxLength: 220 }))
    if (!safe.length) return null
    return safe
  } catch {
    return null
  }
}

function readCache(dateKey: string, variantIndex: number, q?: TrendQuery): TrendItem[] | null {
  try {
    const v2 = parseCache(localStorage.getItem(cacheKeyV2(dateKey, variantIndex, q)))
    if (v2?.length) return v2

    const v2Legacy = parseCache(localStorage.getItem(cacheKeyV2Legacy(dateKey, variantIndex)))
    if (v2Legacy?.length) {
      writeCache(dateKey, variantIndex, v2Legacy, q)
      return v2Legacy
    }

    const v1Raw = localStorage.getItem(cacheKeyV1(dateKey, variantIndex))
    const v1 = parseCache(v1Raw)
    if (v1?.length) {
      writeCache(dateKey, variantIndex, v1, q)
      return v1
    }

    return null
  } catch {
    return null
  }
}

function writeCache(dateKey: string, variantIndex: number, items: TrendItem[], q?: TrendQuery): void {
  try {
    const payload: CachePayload = { items }
    localStorage.setItem(cacheKeyV2(dateKey, variantIndex, q), JSON.stringify(payload))
  } catch {
    // ignore
  }
}

async function fetchTrendSparks(variantIndex: number, q?: TrendQuery): Promise<TrendItem[]> {
  const nq = normalizeTrendQuery(q)
  const params = new URLSearchParams({
    variant: String(variantIndex),
    scope: nq.scope,
    category: nq.category,
  })
  if (nq.scope === 'continent') params.set('continent', nq.continent)

  const resp = await fetch(`/api/trends?${params.toString()}`)
  if (!resp.ok) {
    const msg = await resp.text().catch(() => '')
    throw new Error(msg || `Trends request failed (${resp.status})`)
  }
  const json = (await resp.json().catch(() => null)) as unknown
  const items =
    json && typeof json === 'object' && 'items' in json && Array.isArray((json as { items: unknown }).items)
      ? ((json as { items: unknown[] }).items as unknown[])
      : []

  return items
    .filter(
      (i): i is TrendItem =>
        Boolean(i) &&
        typeof (i as TrendItem).id === 'string' &&
        typeof (i as TrendItem).spark === 'string' &&
        Boolean((i as TrendItem).spark.trim()),
    )
    .map((i) => ({
      id: i.id,
      spark: stripLegacySparkTemplates(i.spark),
      scope: typeof i.scope === 'string' ? i.scope : undefined,
      continent: typeof i.continent === 'string' ? i.continent : undefined,
    }))
    .filter((i) => isBrandSafe(i.spark, { maxLength: 220 }))
}

export async function getDailyTrends(variantIndex: number = 0, q?: TrendQuery): Promise<TrendItem[]> {
  const date = new Date()
  const dateKey = getDateKeyUTC(date)

  const cached = readCache(dateKey, variantIndex, q)
  if (cached && cached.length) {
    fetchTrendSparks(variantIndex, q).then((fresh) => {
      if (fresh.length) writeCache(dateKey, variantIndex, fresh, q)
    })
    return cached
  }

  const built = await fetchTrendSparks(variantIndex, q)
  if (built.length) {
    writeCache(dateKey, variantIndex, built, q)
    return built
  }

  const fallback = readCache(dateKey, variantIndex, q)
  return fallback ?? []
}

export async function getDailyTrendsForce(variantIndex: number = 0, q?: TrendQuery): Promise<TrendItem[]> {
  const date = new Date()
  const dateKey = getDateKeyUTC(date)

  const built = await fetchTrendSparks(variantIndex, q)
  if (built.length) {
    writeCache(dateKey, variantIndex, built, q)
    return built
  }

  const fallback = readCache(dateKey, variantIndex, q)
  return fallback ?? []
}

export function getCachedDailyTrends(variantIndex: number = 0, q?: TrendQuery): TrendItem[] | null {
  const dateKey = getDateKeyUTC(new Date())
  return readCache(dateKey, variantIndex, q)
}

export function getTodayKeyUTC(): string {
  return getDateKeyUTC(new Date())
}
