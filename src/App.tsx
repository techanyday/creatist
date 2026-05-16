import { useEffect, useRef, useState } from 'react'
import { Readability } from '@mozilla/readability'
import CreatePage, { type OutputMode, type Tone } from './pages/CreatePage'
import HomePage from './pages/HomePage'
import { Button } from './components/ui/button'
import {
  getCachedDailyTrends,
  getDailyTrendsForce,
  getTodayKeyUTC,
  type TrendCategory,
  type TrendContinent,
  type TrendItem,
  type TrendScope,
} from './lib/trends'

type Route = 'home' | 'create'

function getRouteFromHash(): Route {
  const hash = window.location.hash || '#/'
  if (hash.startsWith('#/create')) return 'create'
  return 'home'
}

function findFirstUrl(input: string): string | null {
  const m = input.match(/https?:\/\/[^\s)\]}>"]+/i)
  if (!m) return null
  try {
    return new URL(m[0]).toString()
  } catch {
    return null
  }
}

function stripUrlFromInput(input: string, url: string): string {
  return input
    .replace(url, ' ')
    .replace(new RegExp(url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), ' ')
    .trim()
}

async function fetchUrlText(url: string): Promise<string> {
  const proxyUrl = `https://r.jina.ai/${url}`
  const controller = new AbortController()
  const id = window.setTimeout(() => controller.abort(), 9000)
  try {
    const resp = await fetch(proxyUrl, { method: 'GET', signal: controller.signal })
    if (!resp.ok) throw new Error('url_fetch_failed')
    return await resp.text()
  } finally {
    window.clearTimeout(id)
  }
}

async function fetchUrlHtml(url: string): Promise<string> {
  const proxyUrl = `https://r.jina.ai/${url}`
  const controller = new AbortController()
  const id = window.setTimeout(() => controller.abort(), 9000)
  try {
    const resp = await fetch(proxyUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'x-respond-with': 'html',
        'x-no-cache': 'true',
      },
    })
    if (!resp.ok) throw new Error('url_fetch_failed')
    return await resp.text()
  } finally {
    window.clearTimeout(id)
  }
}

function cleanExtractedText(raw: string): string {
  const titleMatch = raw.match(/^\s*title\s*:\s*(.+)$/im)
  const titleLine = titleMatch?.[1]?.trim()

  const lines = raw
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const filtered: string[] = []
  for (const l of lines) {
    if (/^\s*\*\s*\*\s*\*/.test(l)) continue
    if (/^\s*\[\s*skip\s*to\s*content\s*\]/i.test(l)) continue
    if (/^cookie/i.test(l)) continue
    if (/^privacy/i.test(l)) continue
    if (/^subscribe/i.test(l)) continue
    if (/^sign\s*in/i.test(l)) continue
    filtered.push(l)
    if (filtered.length >= 220) break
  }

  const joined = filtered.join(' ')
  if (titleLine && !joined.toLowerCase().includes(titleLine.toLowerCase())) {
    return `${titleLine}. ${joined}`
  }
  return joined
}

function stripHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
}

function stripMarkdownImagesAndLinks(input: string): string {
  const noImages = input.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  const noLinks = noImages.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1')
  return noLinks
}

function stripBareUrls(input: string): string {
  return input.replace(/https?:\/\/[^\s)\]}>"]+/gi, '')
}

function collapseWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim()
}

function cleanForModel(input: string, maxChars: number): string {
  const cleaned = collapseWhitespace(stripBareUrls(stripMarkdownImagesAndLinks(stripHtml(input))))
  if (cleaned.length <= maxChars) return cleaned
  return cleaned.slice(0, maxChars).trim()
}

function extractMetaDescription(doc: Document): string {
  const candidates = [
    'meta[name="description"]',
    'meta[property="og:description"]',
    'meta[name="twitter:description"]',
  ]
  for (const sel of candidates) {
    const el = doc.querySelector(sel) as HTMLMetaElement | null
    const c = el?.content?.trim()
    if (c) return c
  }
  return ''
}

function hostFromUrl(url: string): string {
  try {
    return new URL(url).hostname
  } catch {
    return url
  }
}

async function extractReadableFromUrl(url: string): Promise<{ title: string; text: string; sourceLabel: string }> {
  const sourceLabel = hostFromUrl(url)

  try {
    const html = await fetchUrlHtml(url)
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')

    const metaDesc = extractMetaDescription(doc)
    const fallbackTitle = doc.querySelector('title')?.textContent?.trim() || titleFromUrl(url)

    const article = new Readability(doc).parse()
    const text = cleanForModel(article?.textContent || '', 5200)
    const title = cleanForModel(article?.title || fallbackTitle, 140)

    if (text.length >= 280) {
      return { title, text, sourceLabel }
    }

    const fallbackText = cleanForModel(`${metaDesc} ${doc.body?.textContent ?? ''}`, 5200)
    if (fallbackText) {
      return { title, text: fallbackText, sourceLabel }
    }
    return { title: fallbackTitle, text: cleanForModel(metaDesc || fallbackTitle, 5200), sourceLabel }
  } catch {
    const raw = await fetchUrlText(url)
    const text = cleanForModel(cleanExtractedText(raw), 5200)
    const title = cleanForModel(titleFromUrl(url), 140)
    return { title, text, sourceLabel }
  }
}

function titleFromUrl(url: string): string {
  try {
    const u = new URL(url)
    const slug = (u.pathname.split('/').filter(Boolean).pop() ?? '').replace(/[-_]+/g, ' ').trim()
    if (slug.length >= 8) return slug.slice(0, 110)
    return u.hostname
  } catch {
    return 'Link'
  }
}

type GenerationPayload = {
  platform: OutputMode
  user_content: string
  user_notes?: string
  tone?: string
}

async function prepareGenerationPayload(input: string, platform: OutputMode, tone: Tone): Promise<GenerationPayload> {
  const firstUrl = findFirstUrl(input)
  const MAX_CHARS = 5000

  if (firstUrl) {
    const extracted = await extractReadableFromUrl(firstUrl)
    const notesRaw = stripUrlFromInput(input, firstUrl)
    const user_notes = cleanForModel(notesRaw, 700)

    const combined = cleanForModel(`Title: ${extracted.title}\n\n${extracted.text}`, MAX_CHARS)
    return {
      platform,
      user_content: combined,
      user_notes: user_notes || undefined,
      tone: tone !== 'Default' ? tone : undefined,
    }
  }

  const cleaned = cleanForModel(input, MAX_CHARS)
  return {
    platform,
    user_content: cleaned,
    tone: tone !== 'Default' ? tone : undefined,
  }
}

async function streamGenerate(payload: GenerationPayload, onDelta: (chunk: string) => void): Promise<void> {
  const resp = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!resp.ok) {
    const msg = await resp.text().catch(() => '')
    throw new Error(msg || `Generate failed (${resp.status})`)
  }
  if (!resp.body) return

  const reader = resp.body.getReader()
  const decoder = new TextDecoder()
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    if (!value) continue
    onDelta(decoder.decode(value, { stream: true }))
  }
}

function setRouteHash(route: Route) {
  window.location.hash = route === 'create' ? '#/create' : '#/'
}

function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.top = '0'
      ta.style.left = '0'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (ok) resolve()
      else reject(new Error('Copy failed'))
    } catch (e) {
      reject(e)
    }
  })
}

function normalizeTopicInsert(existing: string, topic: string): string {
  const trimmed = existing.trim()
  const block = `Topic: ${topic}\n\n`
  if (!trimmed) return block

  if (trimmed.startsWith('Topic:')) {
    const lines = existing.split(/\r?\n/)
    lines[0] = `Topic: ${topic}`
    return lines.join('\n')
  }

  return block + existing
}

function Toast({ text }: { text: string }) {
  return (
    <div
      className="fixed left-1/2 bottom-4 z-50 -translate-x-1/2 rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white shadow-2xl"
      role="status"
      aria-live="polite"
    >
      {text}
    </div>
  )
}

function App() {
  const [route, setRoute] = useState<Route>(() => getRouteFromHash())
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const [mainInput, setMainInput] = useState('')
  const [output, setOutput] = useState('')
  const [generatedMode, setGeneratedMode] = useState<OutputMode | null>(null)
  const [statusText, setStatusText] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [todayKey, setTodayKey] = useState(() => getTodayKeyUTC())
  const [variantIndex, setVariantIndex] = useState(0)
  const [pendingFocusInput, setPendingFocusInput] = useState(false)

  const [trendScope, setTrendScope] = useState<TrendScope>('global')
  const [trendContinent, setTrendContinent] = useState<TrendContinent>('africa')
  const [trendCategory, setTrendCategory] = useState<TrendCategory>('all')

  const [items, setItems] = useState<TrendItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const [showingSaved, setShowingSaved] = useState(false)

  useEffect(() => {
    const onHashChange = () => setRoute(getRouteFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      const nextKey = getTodayKeyUTC()
      setTodayKey((prev) => {
        if (prev === nextKey) return prev
        return nextKey
      })
    }, 30_000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    setVariantIndex(0)
    setError(false)
    setShowingSaved(false)
  }, [todayKey])

  const loadTrends = (force?: boolean) => {
    const q = { scope: trendScope, continent: trendContinent, category: trendCategory }
    const cached = getCachedDailyTrends(variantIndex, q)

    if (!force && cached && cached.length) {
      setItems(cached)
      setShowingSaved(typeof navigator !== 'undefined' && 'onLine' in navigator ? !navigator.onLine : false)
    }

    if (typeof navigator !== 'undefined' && 'onLine' in navigator && !navigator.onLine) {
      if (!cached || !cached.length) {
        setError(true)
      }
      setLoading(false)
      return
    }

    if (!cached || !cached.length || force) {
      setLoading(true)
    }
    setError(false)

    getDailyTrendsForce(variantIndex, q)
      .then((fresh) => {
        if (fresh.length) setItems(fresh)
        setShowingSaved(false)
        setLoading(false)
      })
      .catch(() => {
        const fallback = getCachedDailyTrends(variantIndex, q)
        if (fallback && fallback.length) {
          setItems(fallback)
          setShowingSaved(true)
          setError(false)
        } else {
          setItems([])
          setError(true)
        }
        setLoading(false)
      })
  }

  useEffect(() => {
    loadTrends()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayKey, variantIndex, trendScope, trendContinent, trendCategory])

  useEffect(() => {
    if (route !== 'create') return
    if (!pendingFocusInput) return
    const id = window.setTimeout(() => {
      inputRef.current?.focus()
      setPendingFocusInput(false)
    }, 0)
    return () => window.clearTimeout(id)
  }, [route, pendingFocusInput])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2200)
    return () => window.clearTimeout(id)
  }, [toast])

  const onRetry = () => loadTrends(true)

  const onChangeTrendScope = (nextScope: TrendScope, nextContinent: TrendContinent) => {
    setTrendScope(nextScope)
    setTrendContinent(nextContinent)
    setVariantIndex(0)
  }

  const onChangeTrendCategory = (nextCategory: TrendCategory) => {
    setTrendCategory(nextCategory)
    setVariantIndex(0)
  }

  const onCopyOutput = (text: string) => {
    copyToClipboard(text)
      .then(() => setToast('Copied'))
      .catch(() => setToast('Copy failed'))
  }

  const nav = (
    <header className="sticky top-0 z-10 border-b bg-background/70 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between gap-4">
        <a className="text-sm font-semibold tracking-tight" href="#/">
          Creatist
        </a>
        <nav className="flex items-center gap-2" aria-label="Primary">
          <Button asChild variant={route === 'home' ? 'secondary' : 'ghost'} size="sm">
            <a href="#/">Home</a>
          </Button>
          <Button asChild variant={route === 'create' ? 'secondary' : 'ghost'} size="sm">
            <a href="#/create">Create</a>
          </Button>
        </nav>
      </div>
    </header>
  )

  const onUseTopic = (topic: string, navigateToCreate?: boolean) => {
    setMainInput((prev) => normalizeTopicInsert(prev, topic))
    setToast('Topic added')
    if (navigateToCreate) {
      setPendingFocusInput(true)
      setRouteHash('create')
    }
  }

  return (
    <div className="min-h-screen">
      {nav}
      <main className="container py-8">
        {route === 'home' ? (
          <HomePage
            todayISO={todayKey}
            items={items}
            loading={loading}
            error={error}
            showingSaved={showingSaved}
            onRetry={onRetry}
            trendVariantIndex={variantIndex}
            onShuffleTrends={() => setVariantIndex((v) => (v + 1) % 3)}
            trendScope={trendScope}
            trendContinent={trendContinent}
            onChangeTrendScope={onChangeTrendScope}
            trendCategory={trendCategory}
            onChangeTrendCategory={onChangeTrendCategory}
            onUseTopic={(t) => onUseTopic(t, true)}
            onCopyTopic={(t) => {
              copyToClipboard(t)
                .then(() => setToast('Copied'))
                .catch(() => setToast('Copy failed'))
            }}
          />
        ) : (
          <CreatePage
            value={mainInput}
            onChange={setMainInput}
            output={output}
            generatedMode={generatedMode}
            statusText={statusText}
            onCopyOutput={onCopyOutput}
            onGenerate={(platform, tone) => {
              const trimmed = mainInput.trim()
              if (!trimmed) {
                setToast('Paste content first')
                inputRef.current?.focus()
                return
              }

              setGeneratedMode(platform)

              setStatusText('Analyzing content…')
              setOutput('')

              prepareGenerationPayload(trimmed, platform, tone)
                .then((payload) => {
                  setStatusText(`Generating ${platform}…`)
                  return streamGenerate(payload, (chunk) => {
                    setOutput((prev) => prev + chunk)
                  })
                })
                .catch((err) => {
                  const msg = err instanceof Error ? err.message : 'Couldn’t generate right now. Please try again.'
                  setOutput(msg)
                })
                .finally(() => setStatusText(null))
            }}
            inputRef={inputRef}
            todayISO={todayKey}
            items={items}
            loading={loading}
            error={error}
            showingSaved={showingSaved}
            onRetry={onRetry}
            trendVariantIndex={variantIndex}
            onShuffleTrends={() => setVariantIndex((v) => (v + 1) % 3)}
            trendScope={trendScope}
            trendContinent={trendContinent}
            onChangeTrendScope={onChangeTrendScope}
            trendCategory={trendCategory}
            onChangeTrendCategory={onChangeTrendCategory}
            onUseTopic={(t) => onUseTopic(t)}
            onCopyTopic={(t) => {
              copyToClipboard(t)
                .then(() => setToast('Copied'))
                .catch(() => setToast('Copy failed'))
            }}
          />
        )}
      </main>
      {toast ? <Toast text={toast} /> : null}
    </div>
  )
}

export default App
