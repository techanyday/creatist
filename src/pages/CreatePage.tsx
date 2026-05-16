import { useMemo, useRef, useState, type RefObject } from 'react'
import TrendSparks from '../components/TrendSparks'
import type { TrendCategory, TrendContinent, TrendItem, TrendScope } from '../lib/trends'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Textarea } from '../components/ui/textarea'

type Props = {
  value: string
  onChange: (next: string) => void
  output: string
  generatedMode: OutputMode | null
  onCopyOutput: (text: string) => void
  onGenerate: (mode: OutputMode, tone: Tone) => void
  statusText?: string | null
  inputRef: RefObject<HTMLTextAreaElement | null>
  todayISO: string
  items: TrendItem[]
  loading: boolean
  error: boolean
  showingSaved: boolean
  onRetry: () => void
  trendVariantIndex: number
  onShuffleTrends: () => void
  trendScope: TrendScope
  trendContinent: TrendContinent
  onChangeTrendScope: (scope: TrendScope, continent: TrendContinent) => void
  trendCategory: TrendCategory
  onChangeTrendCategory: (category: TrendCategory) => void
  onUseTopic: (topic: string) => void
  onCopyTopic: (topic: string) => void
}

export type OutputMode =
  | 'X Post'
  | 'LinkedIn Post'
  | 'Facebook Post'
  | 'Reddit Post'
  | 'Quora Answer'

export type Tone = 'Default' | 'Professional' | 'Casual' | 'Bold' | 'Friendly' | 'Witty'

const MULTI_PACK_SECTION_TITLES: OutputMode[] = [
  'X Post',
  'LinkedIn Post',
  'Facebook Post',
  'Reddit Post',
  'Quora Answer',
]

type OutputCard = {
  title: string
  text: string
}

function clampToMaxChars(input: string, max: number): string {
  const s = input.trim()
  if (s.length <= max) return s
  const slice = s.slice(0, max)
  const lastSpace = slice.lastIndexOf(' ')
  if (lastSpace > 180) return slice.slice(0, lastSpace).trimEnd() + '…'
  return slice.trimEnd() + '…'
}

function parsePlatformOptions(raw: string, platformHint?: OutputMode | null): OutputCard[] {
  const text = raw.replace(/\r/g, '').trim()
  if (!text) return []

  const explicitHeaderRe =
    /^\s*(X Post|LinkedIn Post|Facebook Post|Reddit Post|Quora Answer)\s+Option\s+(\d+)\s*:\s*$/gim
  const genericHeaderRe = /^\s*(?:Option|Post)\s+(\d+)\s*:?\s*$/gim

  const hits: { idx: number; end: number; platform: string; n: string }[] = []
  let m: RegExpExecArray | null
  while ((m = explicitHeaderRe.exec(text))) {
    hits.push({ idx: m.index, end: explicitHeaderRe.lastIndex, platform: m[1], n: m[2] })
  }

  if (!hits.length) {
    while ((m = genericHeaderRe.exec(text))) {
      const safePlatform = platformHint ? platformHint : 'Output'
      hits.push({ idx: m.index, end: genericHeaderRe.lastIndex, platform: safePlatform, n: m[1] })
    }
  }

  const blocks: { platform: string; n: string; body: string }[] = []

  if (hits.length) {
    for (let i = 0; i < hits.length; i++) {
      const cur = hits[i]
      const next = hits[i + 1]
      const body = text.slice(cur.end, next ? next.idx : text.length).trim()
      if (body) blocks.push({ platform: cur.platform, n: cur.n, body })
    }
  } else {
    blocks.push({ platform: 'Output', n: '1', body: text })
  }

  return blocks
    .map(({ platform, n, body }) => {
      let postText = body.trim()
      if (platform === 'X Post') {
        postText = clampToMaxChars(postText, 280)
      }
      const title = platform === 'Output' ? `Option ${n}` : `${platform} Option ${n}`
      return { title, text: postText }
    })
    .filter((c) => c.text.length)
    .slice(0, 6)
    .map((c, idx) => {
      const n = String(idx + 1)
      const m2 = c.title.match(/^(.*) Option \d+$/)
      const base = m2?.[1] || (platformHint ? platformHint : 'Option')
      const title = base === 'Option' ? `Option ${n}` : `${base} Option ${n}`
      return { ...c, title }
    })
}

function parseMultiPlatformPack(raw: string): OutputCard[] {
  const text = raw.replace(/\r/g, '')
  const re = /^\s*\[(X Post|LinkedIn Post|Facebook Post|Reddit Post|Quora Answer)\]\s*$/gm

  const hits: { title: string; index: number; end: number }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    hits.push({ title: m[1], index: m.index, end: re.lastIndex })
  }
  if (!hits.length) {
    const trimmed = raw.trim()
    return trimmed ? [{ title: 'Output', text: trimmed }] : []
  }

  const cards: OutputCard[] = []
  for (let i = 0; i < hits.length; i++) {
    const cur = hits[i]
    const next = hits[i + 1]
    const slice = text.slice(cur.end, next ? next.index : text.length).trim()
    if (!slice) continue
    cards.push({ title: cur.title, text: slice })
  }

  const ordered: OutputCard[] = []
  for (const t of MULTI_PACK_SECTION_TITLES) {
    const found = cards.find((c) => c.title === t)
    if (found) ordered.push(found)
  }
  for (const c of cards) {
    if (!ordered.some((o) => o.title === c.title)) ordered.push(c)
  }

  const expanded: OutputCard[] = []
  for (const c of ordered) {
    expanded.push(...parsePlatformOptions(c.text, c.title as OutputMode))
  }

  return expanded
}

export default function CreatePage({
  value,
  onChange,
  output,
  generatedMode,
  onCopyOutput,
  onGenerate,
  statusText,
  inputRef,
  todayISO,
  items,
  loading,
  error,
  showingSaved,
  onRetry,
  trendVariantIndex,
  onShuffleTrends,
  trendScope,
  trendContinent,
  onChangeTrendScope,
  trendCategory,
  onChangeTrendCategory,
  onUseTopic,
  onCopyTopic,
}: Props) {
  const [mode, setMode] = useState<OutputMode>('X Post')
  const [tone, setTone] = useState<Tone>('Default')
  const [showTrends, setShowTrends] = useState(false)
  const modeRef = useRef<HTMLSelectElement | null>(null)

  const isTrendTopic = value.trim().startsWith('Topic:')

  const placeholder = useMemo(
    () =>
      'Paste a blog, article, transcript, URL, or topic here…\n\nExample:\nhttps://example.com/blog/how-ai-is-changing-marketing',
    [],
  )

  const outputCards = useMemo<OutputCard[]>(() => {
    const trimmed = output.trim()
    if (!trimmed) return []

    return parsePlatformOptions(output, generatedMode)
  }, [generatedMode, output])

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <CardTitle className="text-2xl">Generator</CardTitle>
              <div className="mt-1 text-sm text-muted-foreground">Paste content, then click Generate when you’re ready.</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="grid min-w-[220px] gap-1 text-sm font-semibold text-foreground">
                Output
                <select
                  ref={modeRef}
                  className="h-11 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as OutputMode)}
                  aria-label="Select output mode"
                >
                  <option value="X Post">X Post</option>
                  <option value="LinkedIn Post">LinkedIn Post</option>
                  <option value="Facebook Post">Facebook Post</option>
                  <option value="Reddit Post">Reddit Post</option>
                  <option value="Quora Answer">Quora Answer</option>
                </select>
                <div className="text-[12px] font-normal text-muted-foreground">
                  Select the platform you want to generate for — we’ll tailor the structure, tone, and formatting automatically.
                </div>
              </label>

              <label className="grid min-w-[220px] gap-1 text-sm font-semibold text-foreground">
                Tone
                <select
                  className="h-11 rounded-md border border-input bg-background px-3 text-sm font-medium text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as Tone)}
                  aria-label="Select tone"
                >
                  <option value="Default">Default</option>
                  <option value="Professional">Professional</option>
                  <option value="Casual">Casual</option>
                  <option value="Bold">Bold</option>
                  <option value="Friendly">Friendly</option>
                  <option value="Witty">Witty</option>
                </select>
                {tone === 'Default' ? (
                  <div className="text-[12px] text-muted-foreground">
                    Default tone is automatically optimized for the selected platform.
                  </div>
                ) : null}
              </label>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div aria-label="Repurpose your content" className="space-y-1">
            <div className="text-sm font-semibold tracking-tight">Repurpose your content</div>
            {!isTrendTopic ? (
              <div className="text-sm text-muted-foreground">
                Paste content such as blog posts, articles, transcripts, URLs, or ideas. We&apos;ll turn it into social media posts.
              </div>
            ) : null}
          </div>

          <div aria-label="Platform orientation" className="text-sm text-muted-foreground">
            Choose an output format to adapt tone and structure for X, LinkedIn, Facebook, Reddit, Quora, or a blog.
          </div>

          <label className="grid gap-2" htmlFor="mainInput">
            <span className="text-xs font-medium text-muted-foreground">Topic / Prompt</span>
            <Textarea
              id="mainInput"
              ref={inputRef}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              rows={10}
              className="text-sm"
            />
          </label>

          <div className="text-xs text-muted-foreground" aria-label="Supported content">
            Works with blogs, articles, transcripts, URLs, newsletters, and ideas.
          </div>

          {statusText ? (
            <div className="text-xs text-muted-foreground" aria-label="Generation status">
              {statusText}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={() => onGenerate(mode, tone)}>
              Generate
            </Button>
            <Button asChild variant="secondary">
              <a href="#/">Back to Home</a>
            </Button>
          </div>

          {output ? (
            <div className="space-y-3 pt-4" aria-label="Generated output">
              <div className="text-sm font-semibold tracking-tight">{generatedMode ? `${generatedMode} Options` : 'Output'}</div>
              <div className="grid gap-3">
                {outputCards.map((c, idx) => (
                  <Card key={`${c.title}-${idx}`} className="bg-primary/5" role="group" aria-label={`${c.title} output`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-sm font-semibold tracking-tight">{c.title}</div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => onCopyOutput(c.text.trim())}
                          aria-label={`Copy ${c.title}`}
                          title="Copy"
                        >
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            aria-hidden="true"
                          >
                            <path
                              d="M9 9H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <rect
                              x="9"
                              y="1"
                              width="14"
                              height="14"
                              rx="2"
                              ry="2"
                              stroke="currentColor"
                              strokeWidth="2"
                            />
                          </svg>
                        </Button>
                      </div>

                      <pre className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-foreground">{c.text}</pre>
                    </CardContent>
                  </Card>
                ))}
              </div>
              <div className="text-xs text-muted-foreground">Tip: You can tweak the tone or regenerate for a different platform.</div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-base">Trend Sparks</CardTitle>
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowTrends((v) => !v)}>
              {showTrends ? 'Hide' : 'Show'}
            </Button>
          </div>
        </CardHeader>
        {showTrends ? (
          <CardContent className="p-0">
            <TrendSparks
              todayISO={todayISO}
              items={items}
              loading={loading}
              error={error}
              showingSaved={showingSaved}
              onRetry={onRetry}
              variantIndex={trendVariantIndex}
              onShuffle={onShuffleTrends}
              scope={trendScope}
              continent={trendContinent}
              onChangeScope={onChangeTrendScope}
              category={trendCategory}
              onChangeCategory={onChangeTrendCategory}
              onUseTopic={(topic) => {
                onUseTopic(topic)
                const el = inputRef.current
                if (el) {
                  el.focus()
                  el.setSelectionRange(0, 0)
                } else {
                  modeRef.current?.focus()
                }
              }}
              onCopyTopic={onCopyTopic}
              compact
            />
          </CardContent>
        ) : null}
      </Card>
    </div>
  )
}