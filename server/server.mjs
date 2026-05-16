import dotenv from 'dotenv'
import express from 'express'
import path from 'path'

dotenv.config({ override: true })

const app = express()
app.use(express.json({ limit: '1mb' }))

function hashToInt(input) {
  const s = String(input || '')
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function dedupeCaseInsensitiveStrings(list) {
  const seen = new Set()
  const out = []
  for (const raw of list || []) {
    const s = String(raw || '').trim().replace(/\s+/g, ' ')
    if (!s) continue
    const k = s.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(s)
  }
  return out
}

function mulberry32(seed) {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let x = Math.imul(t ^ (t >>> 15), 1 | t)
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x)
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

function seededShuffle(array, seed) {
  const rng = mulberry32(seed)
  const a = (array || []).slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}

function clip140(text) {
  const t = String(text || '').trim()
  if (t.length <= 140) return t
  return t.slice(0, 137).trimEnd() + '...'
}

function toSpark(title) {
  const t = String(title || '').trim().replace(/\s+/g, ' ')
  return clip140(t)
}

function idForSpark(spark) {
  return `t_${hashToInt(spark).toString(16)}`
}

async function fetchJson(url, init) {
  const resp = await fetch(url, init)
  if (!resp.ok) throw new Error(`Fetch failed (${resp.status})`)
  return resp.json()
}

function extractRssItemTitles(xml) {
  const s = String(xml || '')
  const items = s.split(/<item[>\s]/i).slice(1)
  const titles = []
  for (const it of items) {
    const m = it.match(/<title>([\s\S]*?)<\/title>/i)
    if (!m) continue
    let t = m[1]
    t = t.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    t = t
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim()
    if (!t) continue
    titles.push(t)
  }
  return titles
}

async function fetchGoogleNewsRssTitles(url) {
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'creatist-dev/1.0',
      Accept: 'application/rss+xml,text/xml,application/xml;q=0.9,*/*;q=0.8',
    },
  })
  if (!resp.ok) return []
  const xml = await resp.text().catch(() => '')
  const titles = extractRssItemTitles(xml)
  return titles
    .map((t) => t.replace(/\s+-\s+[^-]+$/u, '').trim())
    .filter(Boolean)
}

async function fetchHackerNewsFrontPageTitles() {
  const json = await fetchJson('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=50', {
    headers: { 'User-Agent': 'creatist-dev/1.0' },
  }).catch(() => null)
  const hits = json && typeof json === 'object' && 'hits' in json && Array.isArray(json.hits) ? json.hits : []
  return hits
    .map((h) => (h && typeof h.title === 'string' ? h.title.trim() : ''))
    .filter(Boolean)
}

const TREND_CACHE_TTL_MS = 10 * 60 * 1000
const trendSparkCacheByKey = new Map()

function continentKeyToRegion(continentKey) {
  const k = String(continentKey || '').trim().toLowerCase()
  const regions = {
    africa: { gl: 'NG', hl: 'en-NG', ceid: 'NG:en' },
    europe: { gl: 'GB', hl: 'en-GB', ceid: 'GB:en' },
    asia: { gl: 'IN', hl: 'en-IN', ceid: 'IN:en' },
    'north-america': { gl: 'US', hl: 'en-US', ceid: 'US:en' },
    'south-america': { gl: 'BR', hl: 'en', ceid: 'BR:en' },
    oceania: { gl: 'AU', hl: 'en-AU', ceid: 'AU:en' },
  }
  return regions[k] || null
}

const CONTINENT_TITLE_HINTS = {
  africa: {
    include: [
      /\bafrica\b/i,
      /\bnigeria\b/i,
      /\bkenya\b/i,
      /\bsouth\s+africa\b/i,
      /\bghana\b/i,
      /\begypt\b/i,
      /\bmorocco\b/i,
      /\bethiopia\b/i,
      /\buganda\b/i,
      /\btanzania\b/i,
      /\balgeria\b/i,
      /\btunisia\b/i,
      /\bsenegal\b/i,
      /\brwanda\b/i,
      /\bcameroon\b/i,
    ],
  },
  europe: {
    include: [
      /\beurope\b/i,
      /\buk\b|\bunited\s+kingdom\b|\bbritain\b|\bengland\b|\bscotland\b|\bwales\b|\bireland\b/i,
      /\bfrance\b/i,
      /\bgermany\b/i,
      /\bitaly\b/i,
      /\bspain\b/i,
      /\bportugal\b/i,
      /\bnetherlands\b/i,
      /\bbelgium\b/i,
      /\bsweden\b/i,
      /\bnorway\b/i,
      /\bdenmark\b/i,
      /\bfinland\b/i,
      /\bpoland\b/i,
      /\bukraine\b/i,
    ],
  },
  asia: {
    include: [
      /\basia\b/i,
      /\bindia\b/i,
      /\bchina\b/i,
      /\bjapan\b/i,
      /\bkorea\b/i,
      /\bindonesia\b/i,
      /\bpaki?stan\b/i,
      /\bbangladesh\b/i,
      /\bvietnam\b/i,
      /\bthailand\b/i,
      /\bphilippines\b/i,
      /\bmalaysia\b/i,
      /\bsingapore\b/i,
      /\bsri\s+lanka\b/i,
      /\bnepal\b/i,
    ],
  },
  'north-america': {
    include: [
      /\bnorth\s+america\b/i,
      /\busa\b|\bu\.?s\.?a\.?\b|\bunited\s+states\b|\bamerica\b/i,
      /\bcanada\b/i,
      /\bmexico\b/i,
      /\bnew\s+york\b/i,
      /\bcalifornia\b/i,
      /\btexas\b/i,
      /\btwitter\b|\bx\b/i,
    ],
  },
  'south-america': {
    include: [
      /\bsouth\s+america\b/i,
      /\bbrazil\b/i,
      /\bargentina\b/i,
      /\bcolombia\b/i,
      /\bchile\b/i,
      /\bperu\b/i,
      /\bvenezuela\b/i,
      /\buruguay\b/i,
      /\bbolivia\b/i,
      /\becuador\b/i,
    ],
  },
  oceania: {
    include: [
      /\boceania\b/i,
      /\baustralia\b/i,
      /\bnew\s+zealand\b/i,
      /\bsydney\b/i,
      /\bmelbourne\b/i,
      /\bauckland\b/i,
    ],
  },
}

function continentTitleScore(title, continent) {
  const k = String(continent || '').trim().toLowerCase()
  const hints = CONTINENT_TITLE_HINTS[k]
  if (!hints) return { includeHits: 0, score: 0 }
  const includeHits = (hints.include || []).reduce((n, re) => (re.test(title) ? n + 1 : n), 0)
  return { includeHits, score: includeHits }
}

function filterAndRankTitlesForContinent(titles, continent) {
  const k = String(continent || '').trim().toLowerCase()
  if (!k || !(k in CONTINENT_TITLE_HINTS)) return titles

  const scored = (titles || []).map((t) => ({ t, ...continentTitleScore(t, k) }))
  const withHits = scored.filter((x) => x.includeHits > 0)
  const withoutHits = scored.filter((x) => x.includeHits === 0)

  // Prefer titles that clearly mention the chosen continent/countries.
  withHits.sort((a, b) => b.score - a.score)

  // If we have enough continent-relevant headlines, keep the feed strict.
  if (withHits.length >= 12) return withHits.map((x) => x.t)

  // Otherwise, blend in some non-matching titles so the UI isn't empty.
  return [...withHits.map((x) => x.t), ...withoutHits.map((x) => x.t)]
}

function trendCategoryKey(categoryKey) {
  const k = String(categoryKey || '').trim().toLowerCase()
  if (!k || k === 'all') return 'all'
  if (k === 'tech') return 'tech'
  if (k === 'entertainment') return 'entertainment'
  if (k === 'sports') return 'sports'
  if (k === 'business') return 'business'
  if (k === 'health') return 'health'
  if (k === 'lifestyle') return 'lifestyle'
  return 'all'
}

function googleNewsRssUrlsForRegion({ gl, hl, ceid }, category) {
  const googleBase = 'https://news.google.com/rss'
  const q = `hl=${encodeURIComponent(hl)}&gl=${encodeURIComponent(gl)}&ceid=${encodeURIComponent(ceid)}`

  const base = `${googleBase}?${q}`
  const topic = (t) => `${googleBase}/headlines/section/topic/${encodeURIComponent(t)}?${q}`
  const search = (qStr) => `${googleBase}/search?q=${encodeURIComponent(qStr)}&${q}`

  const cat = trendCategoryKey(category)

  if (cat === 'tech') return [topic('TECHNOLOGY'), search('AI OR technology OR software')]
  if (cat === 'business') return [topic('BUSINESS')]
  if (cat === 'entertainment') return [topic('ENTERTAINMENT')]
  if (cat === 'sports') return [topic('SPORTS')]
  if (cat === 'health') return [topic('HEALTH'), search('wellness OR fitness')]
  if (cat === 'lifestyle') return [search('lifestyle OR productivity OR relationships')]

  return [
    base,
    topic('WORLD'),
    topic('TECHNOLOGY'),
    topic('BUSINESS'),
    topic('ENTERTAINMENT'),
    topic('SPORTS'),
    topic('HEALTH'),
    search('lifestyle OR productivity OR relationships'),
  ]
}

async function getTrendSparkTitlesCached({ scope, continent, category }) {
  const now = Date.now()
  const cacheKey = `${String(scope || 'global')}:${String(continent || '')}:${trendCategoryKey(category)}`
  const cached = trendSparkCacheByKey.get(cacheKey)
  if (cached && Array.isArray(cached.titles) && cached.titles.length && now - cached.ts < TREND_CACHE_TTL_MS) {
    return cached.titles
  }

  const safeScope = String(scope || 'global').trim().toLowerCase()
  const cat = trendCategoryKey(category)

  let regions = []
  if (safeScope === 'continent') {
    const r = continentKeyToRegion(continent)
    if (r) regions = [r]
  } else {
    regions = [
      { gl: 'US', hl: 'en-US', ceid: 'US:en' },
      { gl: 'GB', hl: 'en-GB', ceid: 'GB:en' },
      { gl: 'IN', hl: 'en-IN', ceid: 'IN:en' },
    ]
  }

  const urls = regions.flatMap((r) => googleNewsRssUrlsForRegion(r, cat))

  const includeHn = safeScope !== 'continent' && (cat === 'all' || cat === 'tech')

  const settled = await Promise.allSettled([
    ...(includeHn ? [fetchHackerNewsFrontPageTitles()] : []),
    ...urls.map((u) => fetchGoogleNewsRssTitles(u)),
  ])

  const titles = []
  for (const r of settled) {
    if (r.status === 'fulfilled' && Array.isArray(r.value)) titles.push(...r.value)
  }

  const deduped = dedupeCaseInsensitiveStrings(titles)
  const continentTuned = safeScope === 'continent' ? filterAndRankTitlesForContinent(deduped, continent) : deduped
  trendSparkCacheByKey.set(cacheKey, { ts: now, titles: continentTuned })
  return continentTuned
}

async function buildTrendSparks({ variantIndex, scope, continent, category }) {
  const titles = await getTrendSparkTitlesCached({ scope, continent, category })
  const scopeSeed = hashToInt(`${String(scope || 'global')}:${String(continent || '')}:${trendCategoryKey(category)}`)
  const seed =
    ((Math.floor(Date.now() / (10 * 60 * 1000)) + scopeSeed + Number(variantIndex || 0) * 101) >>> 0) || 1
  const shuffled = seededShuffle(titles, seed)
  const sparks = shuffled.map((title) => toSpark(title))
  const deduped = dedupeCaseInsensitiveStrings(sparks).slice(0, 20)
  return deduped.map((spark) => ({
    id: idForSpark(spark),
    spark,
    scope: String(scope || 'global'),
    continent: continent ? String(continent) : undefined,
  }))
}

function getEnv(name) {
  const v = process.env[name]
  return typeof v === 'string' ? v : ''
}

app.get('/api/trends', async (req, res) => {
  const variantIndex = Number(req.query?.variant || '0')
  const scope = String(req.query?.scope || 'global').trim().toLowerCase()
  const continent = String(req.query?.continent || '').trim().toLowerCase()
  const category = String(req.query?.category || 'all').trim().toLowerCase()

  if (scope === 'continent' && !continentKeyToRegion(continent)) {
    res.status(400).end('Invalid continent. Use: africa, europe, asia, north-america, south-america, oceania')
    return
  }

  try {
    const items = await buildTrendSparks({
      variantIndex: Number.isFinite(variantIndex) ? variantIndex : 0,
      scope: scope === 'continent' ? 'continent' : 'global',
      continent: scope === 'continent' ? continent : undefined,
      category,
    })
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ items }))
  } catch (e) {
    res.status(500).end(e instanceof Error ? e.message : 'Failed to fetch trends')
  }
})

function toneDefinition(tone) {
  const t = String(tone || '').trim()
  if (!t || t === 'Default') return ''

  const defs = {
    Professional: 'Formal, structured, authoritative.',
    Casual: 'Relaxed, conversational, simple wording.',
    Bold: 'Confident, provocative, strong statements.',
    Friendly: 'Warm, approachable, engaging.',
    Witty: 'Light humor, clever phrasing, playful tone.',
  }

  return defs[t] ? `Tone definition: ${defs[t]}` : ''
}

function defaultPlatformGuidance(platform) {
  const p = String(platform || '').trim()

  if (p === 'X Post') {
    return [
      'Default platform-optimized tone guidance:',
      '- sharp',
      '- punchy',
      '- curiosity-driven',
      '- short lines',
      '- strong hook at the start',
      '- conversational but intelligent',
      '- end with an engagement question',
      '- minimal hashtags only if relevant',
      'Goal: Content that performs well in fast-scrolling feeds.',
    ].join('\n')
  }

  if (p === 'LinkedIn Post') {
    return [
      'Default platform-optimized tone guidance:',
      '- professional',
      '- insightful',
      '- thought-leadership style',
      '- value-driven',
      '- clear takeaways',
      '- spaced paragraphs',
      '- subtle storytelling',
      '- end with discussion question',
      '- include relevant professional hashtags',
      'Goal: Spark professional conversation and engagement.',
    ].join('\n')
  }

  if (p === 'Facebook Post') {
    return [
      'Default platform-optimized tone guidance:',
      '- conversational',
      '- friendly',
      '- relatable',
      '- storytelling oriented',
      '- emotionally engaging',
      '- natural language',
      '- light emoji usage allowed',
      '- end with engagement question',
      'Goal: Encourage comments and shares.',
    ].join('\n')
  }

  if (p === 'Reddit Post') {
    return [
      'Default platform-optimized tone guidance:',
      '- neutral',
      '- discussion oriented',
      '- authentic',
      '- non-promotional',
      '- clear context',
      '- invites community opinions',
      '- ask open questions',
      'Goal: Encourage natural discussion.',
    ].join('\n')
  }

  if (p === 'Quora Answer') {
    return [
      'Default platform-optimized tone guidance:',
      '- helpful',
      '- structured explanation',
      '- authoritative but approachable',
      '- educational',
      '- practical insights',
      '- step-by-step reasoning where useful',
      'Goal: Provide clear expert answers.',
    ].join('\n')
  }

  return ''
}

function buildSystemPrompt() {
  return [
    'You are an expert content repurposing assistant that rewrites and improves content for specific platforms.',
    'Your job: create algorithm-optimized (“algo-rich”), platform-native output that is publish-ready.',
    '',
    'Global constraints (must follow):',
    '- DO NOT copy sentences verbatim from the input. Rewrite in fresh wording.',
    '- Do not include image markdown, embedded images, or raw HTML.',
    '- Do not output weird markdown links. If referencing a source, mention the website name only (no URLs).',
    '- Keep content brand-safe (no explicit sexual content, hate, illegal activity, or violence promotion).',
    '- Output must be clean text (not JSON).',
    '- No broken numbering or malformed thread markers.',
    '- Use hashtags only when appropriate for the platform; keep them relevant and non-spammy.',
    '- Use hashtags only when appropriate for the platform; avoid spammy or excessive hashtags.',
    '',
    'Output format rules:',
    '- You must output multiple independent post options (these are NOT threads).',
    '- Do NOT use thread numbering like 1/, 2/, 3/.',
    '- Do NOT use --- separators.',
    '- Replace {Platform} with the exact platform label (e.g., "X Post", "LinkedIn Post").',
    '- Use this exact structure for each option:',
    '  {Platform} Option 1:',
    '  <content>',
    '  #Tag1 #Tag2',
    '',
    '  {Platform} Option 2:',
    '  <content>',
    '  #Tag1',
    '',
    '  ... up to Option 6.',
    '- Do NOT output a "Hashtags:" label anywhere.',
    '- If you include hashtags, they MUST appear as the final line of that option (a normal hashtag line like "#Tag1 #Tag2").',
    '- Do not include any other headers, JSON, or explanations.',
    '',
    'Platform behavior:',
    '- You will be given a platform label. Decide the best hook, structure, tone, formatting, and hashtag strategy.',
    '- Each post option must be self-contained and publishable as a standalone post.',
    '- If platform is “X Post”: generate exactly 6 standalone tweets. Each tweet must be <= 280 characters (excluding the optional hashtag line).',
    '  No multi-paragraph essay style. No continuation language like “more below”.',
    '- Hashtag rules by platform:',
    '  - X Post: 0–2 hashtags max (highly relevant only; omit if better without).',
    '  - LinkedIn Post: 3–5 hashtags.',
    '  - Facebook Post: 1–3 hashtags.',
    '  - Reddit Post: no hashtags.',
    '  - Quora Answer: no hashtags.',
  ].join('\n')
}

function buildUserPrompt({ platform, user_content, user_notes, tone }) {
  const safePlatform = String(platform || '').trim() || 'Post'
  const safeTone = typeof tone === 'string' && tone.trim() ? tone.trim() : 'Default'
  const optionCount = 6

  const defaultGuidance = safeTone === 'Default' ? defaultPlatformGuidance(safePlatform) : ''
  const overrideToneDef = safeTone !== 'Default' ? toneDefinition(safeTone) : ''

  const header = [
    `Platform: ${safePlatform}`,
    `Tone: ${safeTone}`,
    overrideToneDef,
    defaultGuidance,
    safeTone === 'Default'
      ? 'Instruction: Because Tone is Default, follow the platform-optimized guidance above.'
      : 'Instruction: Because Tone is not Default, follow the tone definition above while keeping platform-native formatting and structure.',
    '',
    'Input content (clean text):',
    user_content,
    '',
    user_notes ? 'Optional user notes:' : '',
    user_notes || '',
    '',
    'Task:',
    `- Generate exactly ${optionCount} independent, standalone post options for the chosen platform (NOT a thread).`,
    '- Make it feel like a real repurposing tool: strong hook, good flow, clear value.',
    '- Rewrite ideas in original wording. Do not quote the input or copy sentences verbatim.',
    '- Optimize readability for the target platform.',
    '- Ensure publish-ready formatting for the platform.',
    '- Add hashtags only if they improve performance for that platform; keep them minimal and highly relevant.',
    '- Avoid spammy or excessive hashtags.',
    '- Do NOT output a "Hashtags:" label anywhere.',
    '- If you include hashtags, place them naturally on the FINAL line of the option as normal hashtags (e.g. "#Liverpool #PremierLeague").',
    '- Hashtag rules by platform:',
    '  - X Post: 0–2 hashtags max (omit if better without).',
    '  - LinkedIn Post: 3–5 hashtags.',
    '  - Facebook Post: 1–3 hashtags.',
    '  - Reddit Post: no hashtags.',
    '  - Quora Answer: no hashtags.',
    '- Do NOT use --- separators.',
    '- Do NOT output any thread numbering like 1/ 2/ 3/.',
    '- If Platform is "X Post": each option must be a single standalone tweet <= 280 characters (excluding the optional hashtag line).',
    '',
    'Output:',
    '- Return ONLY the final post text.',
  ]
    .filter(Boolean)
    .join('\n')

  return header
}

function clampToMaxChars(input, max) {
  const s = String(input || '').trim()
  if (s.length <= max) return s
  const slice = s.slice(0, max)
  const lastSpace = slice.lastIndexOf(' ')
  if (lastSpace > 180) return slice.slice(0, lastSpace).trimEnd() + '…'
  return slice.trimEnd() + '…'
}

function normalizeNewlines(s) {
  return String(s || '').replace(/\r/g, '')
}

function escapeRegex(input) {
  return String(input || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function validateSinglePlatformOptions(text, platformLabel) {
  const t = normalizeNewlines(text)
  const re = new RegExp(`^\\s*${escapeRegex(platformLabel)}\\s+Option\\s+(\\d+)\\s*:\\s*$`, 'gmi')
  const hits = []
  let m
  while ((m = re.exec(t))) hits.push(m[1])
  const expected = 6
  return hits.length === expected
}


function clampXPostOptions(text) {
  const t = normalizeNewlines(text)
  const headerRe = /^\s*X Post\s+Option\s+(\d+)\s*:\s*$/gim
  const hits = []
  let m
  while ((m = headerRe.exec(t))) {
    hits.push({ idx: m.index, end: headerRe.lastIndex })
  }
  if (!hits.length) return t

  const out = []
  for (let i = 0; i < hits.length; i++) {
    const cur = hits[i]
    const next = hits[i + 1]
    const header = t.slice(cur.idx, cur.end).trimEnd()
    const body = t.slice(cur.end, next ? next.idx : t.length).trim()

    const lines = body.split('\n').map((l) => l.trimEnd())
    const nonEmpty = lines.filter((l) => l.trim().length)

    let hashtagLine = ''
    if (nonEmpty.length) {
      const last = nonEmpty[nonEmpty.length - 1].trim()
      if (/^#\w/.test(last)) hashtagLine = last
    }

    let contentLines = lines
    if (hashtagLine) {
      const idxLast = lines.map((l) => l.trim()).lastIndexOf(hashtagLine)
      if (idxLast >= 0) contentLines = lines.slice(0, idxLast)
    }

    let tweet = contentLines.join(' ').replace(/\s+/g, ' ').trim()
    tweet = clampToMaxChars(tweet, 280)

    out.push(header)
    out.push(tweet)
    if (hashtagLine) out.push(hashtagLine)
    out.push('')
  }

  return out.join('\n').trim() + '\n'
}

function parseHashtagTokensFromLine(line) {
  const s = String(line || '').trim()
  if (!/^#\w/.test(s)) return []
  const tokens = s.split(/\s+/).filter(Boolean)
  return tokens.filter((tok) => tok.startsWith('#'))
}

function normalizeHashtagLineForPlatform(platform, line) {
  const p = String(platform || '').trim()
  const tags = parseHashtagTokensFromLine(line)

  const isRedditOrQuora = p === 'Reddit Post' || p === 'Quora Answer'
  if (isRedditOrQuora) return ''

  let min = 0
  let max = 0

  if (p === 'X Post') {
    min = 0
    max = 2
  } else if (p === 'LinkedIn Post') {
    min = 3
    max = 5
  } else if (p === 'Facebook Post') {
    min = 1
    max = 3
  } else {
    min = 0
    max = 3
  }

  if (!tags.length) return ''

  // For X: never force; for others: keep what the model gave but cap to max.
  if (p === 'X Post') {
    return tags.slice(0, max).join(' ')
  }

  const capped = tags.slice(0, max)
  // If capped would be below min, better to omit than to invent tags.
  if (capped.length < min) return ''
  return capped.join(' ')
}

function normalizeHashtagsInOptions(text, platform) {
  const t = normalizeNewlines(text).trim()
  if (!t) return t

  const headerRe = new RegExp(`^\\s*${escapeRegex(String(platform || '').trim())}\\s+Option\\s+(\\d+)\\s*:\\s*$`, 'gmi')
  const hits = []
  let m
  while ((m = headerRe.exec(t))) hits.push({ idx: m.index, end: headerRe.lastIndex })
  if (!hits.length) return t + '\n'

  const out = []
  for (let i = 0; i < hits.length; i++) {
    const cur = hits[i]
    const next = hits[i + 1]
    const header = t.slice(cur.idx, cur.end).trimEnd()
    const body = t.slice(cur.end, next ? next.idx : t.length).trim()

    const lines = body.split('\n').map((l) => l.trimEnd())
    const nonEmpty = lines.filter((l) => l.trim().length)

    let hashtagLine = ''
    if (nonEmpty.length) {
      const last = nonEmpty[nonEmpty.length - 1].trim()
      if (last.startsWith('#')) hashtagLine = last
    }

    let contentLines = lines
    if (hashtagLine) {
      const idxLast = lines.map((l) => l.trim()).lastIndexOf(hashtagLine)
      if (idxLast >= 0) contentLines = lines.slice(0, idxLast)
    }

    const normalizedHashtags = normalizeHashtagLineForPlatform(platform, hashtagLine)

    out.push(header)
    out.push(contentLines.join('\n').trim())
    if (normalizedHashtags) out.push(normalizedHashtags)
    out.push('')
  }

  return out.join('\n').trim() + '\n'
}


async function callOpenAI({ apiKey, model, system, user, temperature }) {
  let resp
  try {
    const controller = new AbortController()
    const timeoutMs = 60_000
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

    resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        temperature,
        stream: false,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err || 'fetch failed')
    const cause = err && typeof err === 'object' && 'cause' in err ? err.cause : undefined
    const causeMsg =
      cause && typeof cause === 'object'
        ? [
            'code' in cause && typeof cause.code === 'string' ? `code=${cause.code}` : '',
            'message' in cause && typeof cause.message === 'string' ? `message=${cause.message}` : '',
          ]
            .filter(Boolean)
            .join(' ')
        : ''

    throw new Error(
      `OpenAI request failed (network/timeout): ${errMsg}${causeMsg ? ` (${causeMsg})` : ''}. ` +
        'If you are behind a corporate proxy/firewall, Node fetch may not reach api.openai.com.',
    )
  }

  if (!resp.ok) {
    const text = await resp.text().catch(() => '')
    throw new Error(text || `OpenAI request failed (${resp.status})`)
  }

  const json = await resp.json()
  const content = json?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) throw new Error('OpenAI returned empty content')
  return content
}

function buildFormatRepairPrompt({ platform, raw }) {
  const p = String(platform || '').trim() || 'X Post'
  return [
    `Platform: ${p}`,
    '',
    'You are a strict formatter. Your ONLY job is to rewrite the text below into the exact required output format.',
    'Rules you MUST follow:',
    '- Output exactly 6 options.',
    '- Use headings exactly like: "{Platform} Option N:" (replace {Platform} with the exact platform label above).',
    '- Do NOT output a "Hashtags:" label anywhere.',
    '- If you include hashtags, place them as the FINAL line of the option (e.g., "#Liverpool #PremierLeague").',
    '- Hashtag rules by platform:',
    '  - X Post: 0–2 hashtags max (omit if better without).',
    '  - LinkedIn Post: 3–5 hashtags.',
    '  - Facebook Post: 1–3 hashtags.',
    '  - Reddit Post: no hashtags.',
    '  - Quora Answer: no hashtags.',
    '- No other headers, no explanations, no bullets about the rules.',
    '- Do NOT include URLs.',
    '- Do NOT use --- separators.',
    '- Do NOT use thread numbering like 1/ 2/ 3/.',
    '- If Platform is "X Post": each option must be <= 280 characters (excluding the optional hashtag line) and must be a single paragraph.',
    '',
    'Text to format:',
    raw,
  ].join('\n')
}

async function writeInChunks(res, text) {
  const s = String(text || '')
  const CHUNK = 160
  for (let i = 0; i < s.length; i += CHUNK) {
    res.write(s.slice(i, i + CHUNK))
    // yield to flush chunks
    // eslint-disable-next-line no-await-in-loop
    await new Promise((r) => setTimeout(r, 0))
  }
}

app.post('/api/generate', async (req, res) => {
  const apiKey = getEnv('OPENAI_API_KEY')
  if (!apiKey) {
    res.status(500).send('Missing server env var OPENAI_API_KEY')
    return
  }

  const apiKeyTrimmed = apiKey.trim()
  const apiKeyLooksBad =
    apiKeyTrimmed.length < 20 ||
    /\s/.test(apiKeyTrimmed) ||
    /\bPORT\s*=/.test(apiKeyTrimmed) ||
    /\bAPI_PORT\s*=/.test(apiKeyTrimmed)

  if (apiKeyLooksBad) {
    res
      .status(500)
      .send(
        'Invalid OPENAI_API_KEY. Check your .env formatting: OPENAI_API_KEY must be a single line with no spaces/newlines, and PORT/API_PORT must be on its own line.',
      )
    return
  }

  const model = getEnv('OPENAI_MODEL') || 'gpt-4o-mini'

  const body = req.body && typeof req.body === 'object' ? req.body : {}
  const platform = body.platform
  const user_content = typeof body.user_content === 'string' ? body.user_content.trim() : ''
  const user_notes = typeof body.user_notes === 'string' ? body.user_notes.trim() : ''
  const tone = typeof body.tone === 'string' ? body.tone.trim() : ''

  if (!user_content) {
    res.status(400).send('Missing user_content')
    return
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('X-Accel-Buffering', 'no')

  const system = buildSystemPrompt()
  const user = buildUserPrompt({ platform, user_content, user_notes, tone })

  try {
    const raw = await callOpenAI({ apiKey: apiKeyTrimmed, model, system, user, temperature: 0.8 })

    const safePlatform = String(platform || '').trim()
    if (safePlatform === 'Blog Article') {
      res.status(400).end('Blog Article output mode has been removed from this app.')
      return
    }
    if (safePlatform === 'Multi-platform Pack') {
      res.status(400).end('Multi-platform Pack output mode has been removed from this app.')
      return
    }

    const valid = validateSinglePlatformOptions(raw, safePlatform || 'X Post')

    let finalText = raw

    if (!valid) {
      const repairUser = buildFormatRepairPrompt({ platform: safePlatform, raw })
      finalText = await callOpenAI({
        apiKey: apiKeyTrimmed,
        model,
        system: 'You are a strict formatting assistant.',
        user: repairUser,
        temperature: 0.2,
      })
    }

    finalText = normalizeHashtagsInOptions(finalText, safePlatform || 'X Post')

    if (safePlatform === 'X Post') finalText = clampXPostOptions(finalText)

    await writeInChunks(res, finalText)
    res.end()
  } catch (e) {
    res.status(500).end(e instanceof Error ? e.message : 'Failed to generate')
  }
})

const distDir = path.resolve(process.cwd(), 'dist')
app.use(express.static(distDir))
app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'))
})

const port = Number(getEnv('API_PORT') || getEnv('PORT') || '5174')
const server = app.listen(port)
server.on('error', (err) => {
  if (err && typeof err === 'object' && 'code' in err && err.code === 'EADDRINUSE') {
    console.error(`API server port ${port} is already in use. Stop the other process or change API_PORT in .env.`)
    process.exit(1)
  }
  console.error('API server failed to start', err)
  process.exit(1)
})
