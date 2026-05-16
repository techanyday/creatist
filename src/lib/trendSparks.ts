export const categories = [
  'Creators',
  'Business',
  'Tech/AI',
  'Fitness',
  'Lifestyle',
  'Sports',
  'Finance',
  'Relationships',
  'Education',
] as const

export type TrendCategory = (typeof categories)[number]

export const topics: Record<TrendCategory, string[]> = {
  Creators: [
    '3 hooks that stop the scroll',
    'Your content “North Star” in 1 sentence',
    'A weekly posting schedule that actually sticks',
    'How to batch content in 60 minutes',
    'Turn one idea into 10 posts',
    'Before/After: a caption rewrite challenge',
    'The most underrated CTA you can use today',
    'Create a signature series in 5 steps',
    'What I would post if I started from zero',
    'A beginner-friendly content audit checklist',
    'Your “boring” process can be great content',
    '3 mistakes that make videos feel flat',
    'Make your profile instantly clearer',
    'Write like you’re texting a friend (template)',
    'How to repurpose without sounding repetitive',
    'The simplest storytelling arc for short posts',
    'Ideas to reintroduce yourself without cringing',
    'A 30-day creator challenge you can finish',
    'How to give value without giving everything away',
    'The content format you should double down on',
    'Use “opinion + proof” to stand out',
    'A “behind the scenes” post people love',
    'Make one post that answers 10 FAQs',
    'Your first 100 followers: what to focus on',
    'How to write a strong first line (examples)',
    'The easiest way to build a content backlog',
    'A simple framework for educational carousels',
    'What to share when you feel like you have nothing',
    'A checklist for better thumbnails or cover images',
    'How to make your content more specific',
    'A creator routine for low-energy days',
    'Ways to ask better questions in your content',
    'What “consistent” actually means',
    '3 content angles for the same topic',
    'How to turn comments into posts',
    'A “myth vs truth” post template',
    'How to show credibility without bragging',
    'Your next post: start with a surprising fact',
    'How to create a mini-course as a thread',
    'The simplest way to improve your editing flow',
    'Your brand voice in 10 words',
    'A monthly content review ritual',
  ],
  Business: [
    'A simple offer statement that sells',
    'How to price when you feel unsure',
    'Your 1-page business plan (quick version)',
    'The clearest way to explain what you do',
    '3 ways to reduce client churn',
    'A better onboarding email (template)',
    'What to track weekly (without spreadsheets doom)',
    'How to make referrals predictable',
    'A “tiny product” idea you can launch fast',
    'The best follow-up message (non-pushy)',
    'How to write a service page that converts',
    'Turn testimonials into a story',
    'Your ideal client profile in 5 bullets',
    'How to handle “Can you do it cheaper?”',
    'A checklist for smoother project delivery',
    'Build trust before you pitch',
    'A meeting agenda that saves time',
    'What to automate first (small business edition)',
    'Create a clear guarantee (brand-safe)',
    'How to say no professionally',
    'The 3 emails every business should have',
    'The fastest way to clarify your niche',
    'A weekly CEO hour routine',
    'How to turn objections into content',
    'A simple retention playbook',
    'What to do when leads go quiet',
    'How to package your expertise into a product',
    'A “case study” outline you can reuse',
    'The best way to ask for a review',
    'Create a client feedback loop that works',
    'How to write better proposals (short + clear)',
    'Your anti-goals: what you won’t do this quarter',
    'Ways to increase value without adding hours',
    'The simplest upsell that feels helpful',
    'A calm launch checklist',
    'How to set boundaries without sounding harsh',
    'What to do when you’re overbooked',
    'A “behind the business” post idea',
    'Make your offer easier to understand',
    'A monthly metrics check-in (no overwhelm)',
    'How to build an audience without becoming a marketer',
    'A decision filter for new opportunities',
  ],
  'Tech/AI': [
    'AI prompts that improve clarity (not fluff)',
    'How to explain AI to a beginner in 60 seconds',
    'The best “first automation” for non-coders',
    'A simple checklist for safer AI use',
    'What “hallucinations” mean (plain English)',
    'Build a personal knowledge system (simple stack)',
    'How to write better requirements for any tool',
    'A workflow to turn notes into posts',
    'The difference between tools vs systems',
    'AI for summarizing: a better prompt pattern',
    'How to choose software without regret',
    'A beginner guide to keyboard shortcuts',
    'The most useful browser extensions (brand-safe)',
    'How to clean up your digital clutter in 30 minutes',
    'A template for documenting processes',
    'The simplest way to back up your files',
    'How to protect your focus with tech boundaries',
    'What to automate vs what to keep manual',
    'AI for brainstorming: do this, not that',
    'Create a weekly “tech reset” ritual',
    'How to write a good bug report',
    'Your personal “default settings” checklist',
    'AI for rewriting: keep your voice',
    'How to keep passwords organized (safe habits)',
    'A starter guide to Markdown',
    'The best way to name files so you can find them',
    'Explain one tech concept you used to fear',
    'AI for research: questions to ask first',
    'A simple framework for evaluating new tools',
    'How to reduce notifications without missing essentials',
    'AI myths that confuse beginners',
    'How to build a “prompt library” you’ll reuse',
    'A checklist for a cleaner desktop setup',
    'The fastest way to learn a new app',
    'AI for customer support drafts (with guardrails)',
    'How to create SOPs that people actually follow',
    'What “API” means without jargon',
    'AI for planning: turn goals into weekly tasks',
    'How to spot misleading tech claims',
    'The simplest way to speed up your computer (habits)',
    'A weekly review that keeps projects moving',
    'How to reduce tab overload',
  ],
  Fitness: [
    'A 20-minute workout plan for busy days',
    'How to make exercise a “default” habit',
    'Strength training basics: a simple split',
    'The most underrated warm-up routine',
    'A beginner-friendly mobility flow',
    'How to track progress without obsessing',
    '3 cues for better form (common lifts)',
    'The easiest way to increase daily steps',
    'A meal prep plan that doesn’t take over Sunday',
    'Hydration habits that are actually doable',
    'What to do when motivation disappears',
    'A simple recovery checklist',
    'How to build consistency with tiny sessions',
    'The “minimum effective dose” workout idea',
    'A week of no-equipment workouts',
    'How to choose goals that keep you going',
    'A realistic morning routine for energy',
    'Posture basics for desk days',
    'How to create a flexible training schedule',
    'Protein 101: simple plate ideas',
    'A beginner guide to progressive overload',
    'How to get back on track after a break',
    'Stretching vs mobility (quick explanation)',
    'A calm approach to nutrition tracking',
    'How to train when you’re low on sleep',
    'The simplest core routine you can repeat',
    'A cardio plan that doesn’t feel miserable',
    '3 ways to make workouts more fun',
    'How to reduce soreness (sane tips)',
    'A weekly fitness plan you can sustain',
    'How to set better fitness expectations',
    'The best habit to pair with your workout',
    'A “gym confidence” checklist for beginners',
    'How to build a home workout corner',
    'The most common beginner mistake (and fix)',
    'A simple checklist for healthier snacks',
    'How to stay active on travel days',
    'A step-by-step plan for your first pull-up (scaled)',
    'How to make your workouts easier to start',
    'A recovery day routine that feels good',
    'The easiest way to add movement breaks',
    'A “done is better” workout mindset',
  ],
  Lifestyle: [
    'A simple daily reset routine',
    'How to declutter one drawer in 10 minutes',
    'A weekly planning ritual you’ll keep',
    'The best way to start journaling (no pressure)',
    'How to build a calming evening routine',
    'Tiny habits that make mornings smoother',
    'A “low mental load” grocery list template',
    'How to design a cozy workspace',
    'Your phone settings for a calmer day',
    'A simple self-care menu (pick 1)',
    'How to stop overcommitting (scripts)',
    'A weekend routine that feels restorative',
    'The easiest way to keep a tidy home',
    'How to make time for hobbies again',
    'A “Sunday reset” checklist',
    'How to simplify decisions with defaults',
    'A minimalist approach to to-do lists',
    'How to create better boundaries with time',
    'A guide to saying yes to yourself',
    'Make your space work for your habits',
    'A budget-friendly home refresh idea',
    'How to plan meals without burnout',
    'A simple system for remembering birthdays',
    'How to read more without forcing it',
    'A “digital detox” you can actually do',
    'How to build a morning walk habit',
    'Small ways to feel more present',
    'A checklist for a better sleep environment',
    'How to do a personal quarterly review',
    'A simple method to reduce screen time',
    'Create a “things I love” list',
    'How to make chores easier (pairing strategy)',
    'A 15-minute home reset routine',
    'How to keep friendships alive (simple)',
    'A no-stress approach to goal setting',
    'Your “perfect day” blueprint (realistic)',
    'How to stop doomscrolling (practical)',
    'A guide to building confidence quietly',
    'How to organize your photos quickly',
    'A better way to plan your week',
    'A simple gratitude practice that feels real',
    'How to create a personal style uniform',
  ],
  Sports: [
    'Pre-game routine ideas for focus',
    'How to build confidence on competition day',
    'The best way to practice under pressure',
    'A simple speed and agility session',
    'Team communication habits that win games',
    'How to bounce back after a bad play',
    'A warm-up checklist for any sport',
    'How to train your “game IQ”',
    'The most important recovery habit for athletes',
    'How to set practice goals that matter',
    'A mental reset you can do in 30 seconds',
    'How to improve consistency (not just peaks)',
    'A simple off-season plan outline',
    'How to structure a skill session',
    'The best drills for better footwork',
    'How to handle nerves before a match',
    'A guide to smarter rest days',
    'How to track performance without stress',
    'The “1% better” training idea',
    'How to make practice more game-like',
    'A quick guide to visualization for athletes',
    'How to build teamwork chemistry',
    'What to do after a loss (productive routine)',
    'The simplest way to improve endurance',
    'How to prepare the night before a game',
    'A checklist for staying hydrated in sports',
    'How to focus when the crowd is loud',
    'A better way to review your performance',
    'How to build a pre-shot routine',
    'How to train fundamentals when you’re bored',
    'A simple mobility routine for athletes',
    'How to recover faster between sessions',
    'How to build self-talk that helps',
    'The best way to practice consistency',
    'How to build strength for your sport',
    'A guide to setting realistic season goals',
    'How to stay sharp during long tournaments',
    'A simple drill to improve coordination',
    'How to balance school/work and training',
    'A quick guide to nutrition for game days',
    'How to stay disciplined in the off-season',
    'A calm routine for handling pressure moments',
  ],
  Finance: [
    'A simple budget that doesn’t feel restrictive',
    'How to build an emergency fund (small steps)',
    'The easiest way to track spending weekly',
    'A checklist for reducing subscription creep',
    'How to negotiate a bill (script idea)',
    'A beginner guide to saving consistently',
    'How to set financial goals you’ll keep',
    'A “money date” routine once a week',
    'The simplest way to organize your accounts',
    'How to avoid impulse spending (practical)',
    'A method to plan for annual expenses',
    'How to review your bank statements quickly',
    'A checklist for building better credit habits',
    'How to create a sinking funds system',
    'The best way to plan a big purchase',
    'How to save without feeling deprived',
    'A guide to simplifying your finances',
    'How to create a “fun money” rule',
    'A checklist for a monthly money reset',
    'How to automate savings safely',
    'A simple plan to pay down debt faster',
    'How to plan for irregular income (basic)',
    'A beginner guide to financial priorities',
    'How to spot sneaky fees',
    'A method to separate needs vs wants',
    'How to create a stress-free bill system',
    'A checklist for starting a side income plan',
    'How to cut costs without cutting joy',
    'A simple rule for raising savings rate',
    'How to plan for a vacation financially',
    'A beginner guide to investing terms (plain)',
    'How to set up a financial dashboard',
    'A checklist for your next salary conversation',
    'How to build a “buffer” in your account',
    'A simple way to reduce money anxiety',
    'How to compare prices quickly (habits)',
    'A checklist for smarter online shopping',
    'How to plan meals to save money',
    'A method to avoid late fees forever',
    'How to make saving feel rewarding',
    'A simple approach to financial minimalism',
    'How to evaluate a purchase in 60 seconds',
  ],
  Relationships: [
    'A better way to listen (simple steps)',
    'How to communicate needs clearly',
    'A weekly check-in question to try',
    'How to set boundaries without guilt',
    'The simplest way to resolve small conflicts',
    'How to apologize well (template)',
    'A guide to giving feedback kindly',
    'How to build trust with consistency',
    'A “repair” conversation starter',
    'How to stop assumptions from spiraling',
    'A quick guide to healthier texting habits',
    'How to plan quality time without pressure',
    'A checklist for being a better friend',
    'How to ask for help more comfortably',
    'Ways to show appreciation daily',
    'How to handle misunderstandings calmly',
    'A simple script for tough conversations',
    'How to make space for different opinions',
    'A habit that improves any relationship',
    'How to be more present in conversations',
    'A guide to conflict styles (simple)',
    'How to stop keeping score',
    'A better way to say “no”',
    'How to rebuild connection after a busy season',
    'Questions that deepen relationships',
    'How to support someone without fixing',
    'How to handle criticism without shutting down',
    'A simple way to express gratitude',
    'How to handle family dynamics (boundaries)',
    'A guide to making plans that stick',
    'How to bring up something small early',
    'How to celebrate others without comparison',
    'A checklist for healthier arguments',
    'How to maintain friendships as an adult',
    'A “hard day” support menu',
    'How to stay kind when stressed',
    'A simple way to ask better questions',
    'How to handle silence comfortably',
    'A guide to repairing after conflict',
    'How to show love in practical ways',
    'A small ritual for staying connected',
    'How to make introductions less awkward',
  ],
  Education: [
    'How to study in 25-minute blocks',
    'A simple note-taking method to try',
    'How to learn faster with retrieval practice',
    'A checklist for better online courses',
    'How to stay consistent with a learning goal',
    'The simplest way to beat procrastination',
    'How to build a weekly study plan',
    'A guide to asking better questions in class',
    'How to write a great summary (template)',
    'A study routine for busy schedules',
    'How to remember what you read',
    'The best way to prep for an exam week',
    'How to take breaks that actually help',
    'A quick guide to active recall',
    'How to make flashcards that work',
    'A checklist for writing better essays',
    'How to improve focus while studying',
    'A guide to learning a new skill from scratch',
    'How to build a reading habit for school',
    'A simple way to review notes daily',
    'How to learn from mistakes without stress',
    'A template for project planning',
    'How to give a better presentation',
    'How to study with friends effectively',
    'A guide to time-blocking for students',
    'How to make learning feel less overwhelming',
    'A method to organize assignments',
    'How to improve your writing clarity',
    'A checklist for better research habits',
    'How to use practice tests wisely',
    'A guide to building a portfolio project',
    'How to prepare for an interview (basics)',
    'A simple rubric for self-grading work',
    'How to set learning goals you can measure',
    'A guide to deep work sessions',
    'How to learn vocabulary faster',
    'A method to read textbooks efficiently',
    'How to plan a study sprint weekend',
    'A quick guide to mind maps',
    'How to stay calm during exams',
    'A checklist for better group projects',
    'How to use feedback to improve',
  ],
}

export function getDailySeed(date: Date = new Date()): number {
  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const d = date.getDate()
  return y * 10000 + m * 100 + d
}

export function dateKeyISO(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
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

function hashStringToInt(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function seededShuffle<T>(array: T[], seed: number): T[] {
  const rng = mulberry32(seed)
  const a = array.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}

export function seededPick<T>(array: T[], seed: number, n: number): T[] {
  return seededShuffle(array, seed).slice(0, n)
}

export type DailyTrendSparks = {
  dateKey: string
  todayISO: string
  daySeed: number
  categories: TrendCategory[]
  topicsByCategory: Record<TrendCategory, string[]>
}

export type DailyEvergreenSparks = {
  todayISO: string
  daySeed: number
  topics: string[]
}

export function getDailyTrendSparks(date: Date = new Date(), variant: number = 0): DailyTrendSparks {
  const todayISO = dateKeyISO(date)
  const daySeed = getDailySeed(date)
  const variantSeed = (daySeed + (variant + 1) * 1013) >>> 0

  const pickedCategories = seededPick(
    categories as unknown as TrendCategory[],
    variantSeed,
    4,
  )

  const topicsByCategory = {} as Record<TrendCategory, string[]>

  for (const cat of pickedCategories) {
    const catSeed = (variantSeed ^ hashStringToInt(cat)) >>> 0
    topicsByCategory[cat] = seededPick(topics[cat], catSeed, 5)
  }

  return {
    dateKey: todayISO,
    todayISO,
    daySeed,
    categories: pickedCategories,
    topicsByCategory,
  }
}

export function flattenDailyTrendSparks(data: DailyTrendSparks): string[] {
  return data.categories.flatMap((cat) => data.topicsByCategory[cat])
}

export function getDailyEvergreenSparks(
  date: Date = new Date(),
  variant: number = 0,
  n: number = 20,
): DailyEvergreenSparks {
  const data = getDailyTrendSparks(date, variant)
  const list = flattenDailyTrendSparks(data)
  return {
    todayISO: data.todayISO,
    daySeed: data.daySeed,
    topics: list.slice(0, Math.max(0, Math.min(n, list.length))),
  }
}
