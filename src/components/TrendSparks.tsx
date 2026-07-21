import { useMemo } from 'react'
import type { TrendCategory, TrendContinent, TrendItem, TrendScope } from '../lib/trends'
import { cn } from '../lib/utils'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

type Props = {
  todayISO: string
  items: TrendItem[]
  loading: boolean
  error: boolean
  showingSaved: boolean
  onRetry: () => void
  variantIndex: number
  onShuffle: () => void
  scope: TrendScope
  continent: TrendContinent
  onChangeScope: (scope: TrendScope, continent: TrendContinent) => void
  category: TrendCategory
  onChangeCategory: (category: TrendCategory) => void
  onUseTopic: (topic: string) => void
  onCopyTopic: (topic: string) => void
  compact?: boolean
}

type SparkCategoryId =
  | 'all'
  | 'tech'
  | 'entertainment'
  | 'sports'
  | 'business'
  | 'health'
  | 'lifestyle'

const CATEGORY_ORDER: SparkCategoryId[] = [
  'all',
  'entertainment',
  'sports',
  'tech',
  'lifestyle',
  'business',
  'health',
]

const CATEGORY_LABEL: Record<SparkCategoryId, string> = {
  all: 'All',
  tech: 'Tech',
  entertainment: 'Entertainment',
  sports: 'Sports',
  lifestyle: 'Lifestyle',
  business: 'Business',
  health: 'Health',
}

const CONTINENT_ORDER: TrendContinent[] = ['africa', 'europe', 'asia', 'north-america', 'south-america', 'oceania']

const CONTINENT_LABEL: Record<TrendContinent, string> = {
  africa: 'Africa',
  europe: 'Europe',
  asia: 'Asia',
  'north-america': 'North America',
  'south-america': 'South America',
  oceania: 'Oceania',
}

function scopeLabel(scope: TrendScope, continent: TrendContinent): string {
  if (scope === 'continent') return CONTINENT_LABEL[continent]
  return 'Global'
}

export default function TrendSparks({
  todayISO,
  items,
  loading,
  error,
  showingSaved,
  onRetry,
  variantIndex,
  onShuffle,
  scope,
  continent,
  onChangeScope,
  category,
  onChangeCategory,
  onUseTopic,
  onCopyTopic,
  compact,
}: Props) {
  const skeleton = useMemo(() => Array.from({ length: 20 }, (_, i) => `s_${i}`), [])
  const showingFewer = !loading && !error && items.length > 0 && items.length < 8

  const showCategoryEmpty = !loading && !error && category !== 'all' && items.length === 0

  const activeTabClass = 'ring-2 ring-primary ring-offset-2 ring-offset-background border-primary font-semibold'

  return (
    <section className={cn('p-6', compact && 'p-4')} aria-label="Trend Sparks">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">Trending topics you can quickly turn into social media posts</h2>
            <Badge aria-label="Trend scope">{scopeLabel(scope, continent)}</Badge>
            <Badge aria-label="Updates daily">Updates daily</Badge>
          </div>
          {!compact ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Use a topic below, or paste your own content instead.
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-muted-foreground">Today: {todayISO}</div>
          <Button type="button" variant="secondary" onClick={onShuffle} aria-label="Shuffle today’s Trend Sparks">
            Shuffle ({variantIndex + 1}/3)
          </Button>
        </div>
      </div>

      {!error ? (
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Trend scope">
          <Button
            type="button"
            role="tab"
            aria-selected={scope === 'global'}
            variant={scope === 'global' ? 'secondary' : 'outline'}
            size="sm"
            className={cn(scope === 'global' && activeTabClass)}
            onClick={() => onChangeScope('global', continent)}
          >
            Global
          </Button>
          {CONTINENT_ORDER.map((c) => (
            <Button
              key={c}
              type="button"
              role="tab"
              aria-selected={scope === 'continent' && continent === c}
              variant={scope === 'continent' && continent === c ? 'secondary' : 'outline'}
              size="sm"
              className={cn(scope === 'continent' && continent === c && activeTabClass)}
              onClick={() => onChangeScope('continent', c)}
            >
              {CONTINENT_LABEL[c]}
            </Button>
          ))}
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {showingSaved && !error ? (
          <div className="text-xs text-muted-foreground" aria-label="Saved trends">
            Showing saved trends.
          </div>
        ) : null}

        {showingFewer ? (
          <div className="text-xs text-muted-foreground" aria-label="Fewer trends">
            Showing fewer trends today to keep topics brand-safe.
          </div>
        ) : null}

        {!error ? (
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Trend categories">
            {CATEGORY_ORDER.map((id) => {
              const active = id === category
              return (
                <Button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  variant={active ? 'secondary' : 'outline'}
                  size="sm"
                  className={cn(active && activeTabClass)}
                  onClick={() => onChangeCategory(id)}
                >
                  {CATEGORY_LABEL[id]}
                </Button>
              )
            })}
          </div>
        ) : null}

        {showCategoryEmpty ? (
          <div className="text-xs text-muted-foreground" aria-label="Empty category">
            No trends in this category today.
          </div>
        ) : null}

        {error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background p-4" aria-label="Trends unavailable">
            <div className="text-sm font-medium">Couldn’t load trends right now.</div>
            <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        ) : loading && !items.length ? (
          <div className="grid gap-3 sm:grid-cols-2" role="list" aria-label="Loading trends">
            {skeleton.map((k) => (
              <div key={k} className="rounded-lg border bg-background p-4" role="listitem">
                <div className="h-3 w-full rounded-full bg-foreground/10" />
                <div className="mt-3 h-3 w-2/3 rounded-full bg-foreground/10" />
                <div className="mt-4 flex gap-2">
                  <div className="h-9 w-24 rounded-md bg-foreground/10" />
                  <div className="h-9 w-20 rounded-md bg-foreground/10" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={cn('grid gap-3', compact ? 'grid-cols-1' : 'sm:grid-cols-2')} role="list" aria-label="Trend sparks">
            {items.map((it) => (
              <div key={it.id} className="flex min-w-0 flex-col gap-3 rounded-lg border bg-background p-4" role="listitem">
                <div className="font-medium leading-snug" title={it.spark}>
                  {it.spark}
                </div>
                <div className="text-xs text-muted-foreground">Use this topic or paste your own content instead.</div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" onClick={() => onUseTopic(it.spark)}>
                    Repurpose
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onCopyTopic(it.spark)}
                    aria-label={`Copy topic: ${it.spark}`}
                  >
                    Copy
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 text-xs text-muted-foreground" aria-label="Trend Sparks summary">
        Showing {items.length} topics for {todayISO}.
      </div>
    </section>
  )
}
