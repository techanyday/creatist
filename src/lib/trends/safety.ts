function escapeRegexLiteral(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildKeywordRegex(keywords: string[]): RegExp {
  const parts = keywords
    .map((k) => k.trim())
    .filter(Boolean)
    .map((k) => k.split(/\s+/).map(escapeRegexLiteral).join('\\s+'))
  return new RegExp(`\\b(?:${parts.join('|')})\\b`, 'i')
}

const WAR_MILITARY_KEYWORDS = [
  'military',
  'armed',
  'war',
  'warfare',
  'invasion',
  'invaded',
  'conflict',
  'uprising',
  'coup',
  'insurgent',
  'militant',
  'army',
  'navy',
  'air force',
  'marine',
  'marines',
  'soldier',
  'soldiers',
  'troops',
  'commander',
  'general',
  'missile',
  'missiles',
  'rocket',
  'rockets',
  'drone',
  'drones',
  'artillery',
  'bomb',
  'bombing',
  'explosion',
  'nuclear',
  'deterrence',
  'uranium',
  'sanctions',
  'terrorism',
  'terrorist',
  'isis',
  'hamas',
  'al qaeda',
  'hostage',
  'kidnapping',
]

const POLITICS_KEYWORDS = [
  'president',
  'prime minister',
  'election',
  'vote',
  'voting',
  'campaign',
  'senator',
  'congress',
  'parliament',
  'democrat',
  'republican',
  'conservative',
  'liberal',
  'left wing',
  'left-wing',
  'right wing',
  'right-wing',
  'trump',
  'biden',
  'obama',
  'clinton',
  'macron',
  'putin',
  'zelensky',
  'geopolitical',
  'diplomacy',
  'foreign policy',
]

const VIOLENCE_CRIME_KEYWORDS = [
  'killed',
  'murder',
  'shooting',
  'stabbed',
  'blood',
  'dead',
  'assault',
  'rape',
  'torture',
  'gore',
  'kidnap',
  'kidnapping',
]

const SEXUAL_KEYWORDS = ['sex', 'porn', 'onlyfans', 'nsfw', 'nude', 'fetish']

const SELF_HARM_KEYWORDS = ['suicide', 'self harm', 'self-harm']

const DRUGS_KEYWORDS = ['cocaine', 'meth', 'heroin', 'fentanyl']

const HATE_HARASSMENT_KEYWORDS = [
  'hate speech',
  'racist',
  'racism',
  'antisemitic',
  'anti-semitic',
  'islamophobic',
  'homophobic',
  'nazi',
  'white supremacist',
  'harassment',
]

const PROFANITY_KEYWORDS = ['fuck', 'shit', 'cunt']

const EXTRA_SENSITIVE_KEYWORDS = ['breaking', 'attack', 'strike', 'raid', 'threat']

const WIKI_META_RE = /^(Main_Page|Special:|Help:|Wikipedia:|File:|Category:|Template:)/i

const WAR_MILITARY_RE = buildKeywordRegex(WAR_MILITARY_KEYWORDS)
const POLITICS_RE = buildKeywordRegex(POLITICS_KEYWORDS)
const VIOLENCE_CRIME_RE = buildKeywordRegex(VIOLENCE_CRIME_KEYWORDS)
const SEXUAL_RE = buildKeywordRegex(SEXUAL_KEYWORDS)
const SELF_HARM_RE = buildKeywordRegex(SELF_HARM_KEYWORDS)
const DRUGS_RE = buildKeywordRegex(DRUGS_KEYWORDS)
const HATE_HARASSMENT_RE = buildKeywordRegex(HATE_HARASSMENT_KEYWORDS)
const PROFANITY_RE = buildKeywordRegex(PROFANITY_KEYWORDS)
const EXTRA_SENSITIVE_RE = buildKeywordRegex(EXTRA_SENSITIVE_KEYWORDS)

export function getSensitivityScore(title: string): number {
  const t = title.trim()
  if (!t) return 99

  let score = 0
  if (WAR_MILITARY_RE.test(t)) score += 2
  if (POLITICS_RE.test(t)) score += 2
  if (VIOLENCE_CRIME_RE.test(t)) score += 2

  if (EXTRA_SENSITIVE_RE.test(t)) score += 1

  return score
}

export function isBrandSafe(text: string, opts?: { maxLength?: number }): boolean {
  const t = text.trim()
  if (!t) return false
  const maxLength = opts?.maxLength ?? 120
  if (t.length > maxLength) return false
  if (WIKI_META_RE.test(t)) return false

  if (WAR_MILITARY_RE.test(t)) return false
  if (POLITICS_RE.test(t)) return false
  if (VIOLENCE_CRIME_RE.test(t)) return false
  if (SEXUAL_RE.test(t)) return false
  if (SELF_HARM_RE.test(t)) return false
  if (DRUGS_RE.test(t)) return false
  if (HATE_HARASSMENT_RE.test(t)) return false
  if (PROFANITY_RE.test(t)) return false

  if (getSensitivityScore(t) >= 2) return false

  return true
}
