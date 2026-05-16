import { useState } from 'react'
import TrendSparks from '../components/TrendSparks'
import type { TrendCategory, TrendContinent, TrendItem, TrendScope } from '../lib/trends'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'

type Props = {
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

export default function HomePage({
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
  const [showOverview, setShowOverview] = useState(false)

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <CardContent className="p-6 sm:p-10">
          <div className="max-w-3xl">
            <div className="text-sm font-semibold text-primary">Creatist</div>
            <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
              Turn any content into ready-to-post social media content.
            </h1>
            <p className="mt-4 text-pretty text-base text-muted-foreground sm:text-lg">
              Paste a blog, article, transcript, URL, or trending topic and instantly generate posts tailored for social
              platforms.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <a href="#/create">Start Repurposing Content</a>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <a href="#trend-sparks">Browse Trend Sparks</a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card aria-label="Overview">
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-base font-semibold tracking-tight">About Creatist</div>
              <div className="mt-1 text-sm text-muted-foreground">A quick overview of what you can repurpose and how it works.</div>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={() => setShowOverview((v) => !v)}>
              {showOverview ? 'Hide' : 'Show'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {showOverview ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card aria-label="What you can repurpose">
            <CardContent className="p-6">
              <div className="text-base font-semibold tracking-tight">Repurpose content from anywhere</div>
              <div className="mt-4 flex flex-wrap gap-2" aria-label="Repurpose examples">
                {[
                  'Blog posts',
                  'Articles',
                  'YouTube transcripts',
                  'Podcast transcripts',
                  'Website URLs',
                  'News stories',
                  'Trending topics',
                  'Notes or ideas',
                ].map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-4 text-sm text-muted-foreground">
                Paste any content and transform it into engaging posts for multiple platforms.
              </div>
            </CardContent>
          </Card>

          <Card aria-label="How it works">
            <CardContent className="p-6">
              <div className="text-base font-semibold tracking-tight">How it works</div>
              <div className="mt-4 grid gap-3">
                {[
                  {
                    k: 'Step 1',
                    t: 'Paste or choose content',
                    d: 'Paste a blog, article, transcript, URL, or choose a trending topic.',
                  },
                  {
                    k: 'Step 2',
                    t: 'Generate platform-ready posts',
                    d: 'Instantly generate posts tailored for platforms like Twitter, LinkedIn, Instagram, and more.',
                  },
                  {
                    k: 'Step 3',
                    t: 'Edit and publish',
                    d: 'Adjust the tone, copy the content, and publish anywhere.',
                  },
                ].map((s) => (
                  <div key={s.k} className="rounded-lg border bg-background p-4">
                    <div className="text-xs font-semibold text-primary">{s.k}</div>
                    <div className="mt-1 font-semibold tracking-tight">{s.t}</div>
                    <div className="mt-1 text-sm text-muted-foreground">{s.d}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div id="trend-sparks" className="scroll-mt-20">
        <Card>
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
              onUseTopic={onUseTopic}
              onCopyTopic={onCopyTopic}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
