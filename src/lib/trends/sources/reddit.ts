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

type RedditListing = {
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

const SUBREDDIT_GROUPS: string[][] = [
  ['technology', 'futurology', 'science', 'productivity'],
  ['lifeprotips', 'selfimprovement', 'books', 'movies'],
  ['television', 'music', 'food', 'travel'],
]

function parseListingTitles(json: RedditListing): string[] {
  const children = json?.data?.children ?? []
  return children
    .map((c) => c?.data)
    .filter(Boolean)
    .filter((d) => !d?.over_18)
    .filter((d) => !d?.stickied)
    .map((d) => (d?.title ?? '').trim())
    .filter(Boolean)
}

export async function fetchRedditSafeTitles(attempt: number = 0): Promise<string[]> {
  const limit = attempt >= 1 ? 60 : 35

  const settled = await Promise.allSettled(
    SUBREDDIT_GROUPS.map(async (group) => {
      const url = `https://www.reddit.com/r/${group.join('+')}/hot.json?limit=${limit}`
      const resp = await fetchWithTimeout(url, 7000)
      if (!resp.ok) throw new Error('reddit_failed')
      const json = (await resp.json()) as RedditListing
      return parseListingTitles(json)
    }),
  )

  const titles: string[] = []
  for (const s of settled) {
    if (s.status === 'fulfilled') titles.push(...s.value)
  }

  if (!titles.length) throw new Error('reddit_failed')
  return titles
}
