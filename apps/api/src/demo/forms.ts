import {
  defaultScreens,
  THEME_PRESETS,
  type Answers,
  type DraftContent,
  type Question,
  type QuestionOf,
  type Rule,
  type Theme,
} from '@poppyform/shared'
import type { Rng } from './rng'

/**
 * The forms a demo account starts with, and how their made-up respondents answer.
 * Each form shows off different features: logic, themes, every question type, and enough
 * responses for the charts to look like a real survey.
 */

export type DemoForm = {
  title: string
  content: DraftContent
  /** How many people started it, and how many of those finished. */
  responses: number
  completion: number
  /** How long ago the form was published, in days. Responses fall after that. */
  ageDays: number
  answer: (r: Rng) => Answers
}

const theme = (id: string): Theme => structuredClone(THEME_PRESETS.find((p) => p.id === id)!.theme)

// Builders that fill in every field a question type needs. `key` makes the option ids.
const base = (id: string, title: string, required = true) => ({
  id: `q_${id}`,
  title,
  description: '',
  required,
})
const opts = (key: string, labels: string[]) =>
  labels.map((label, i) => ({ id: `o_${key}${String.fromCharCode(97 + i)}`, label }))

const shortText = (id: string, title: string, required = true): QuestionOf<'short_text'> => ({
  ...base(id, title, required),
  type: 'short_text',
  placeholder: '',
  maxLength: null,
})
const longText = (id: string, title: string, required = true): QuestionOf<'long_text'> => ({
  ...base(id, title, required),
  type: 'long_text',
  placeholder: '',
  maxLength: null,
})
const email = (id: string, title: string, required = true): QuestionOf<'email'> => ({
  ...base(id, title, required),
  type: 'email',
  placeholder: '',
})
const single = (
  id: string,
  title: string,
  labels: string[],
  allowOther = false,
): QuestionOf<'single_choice'> => ({
  ...base(id, title),
  type: 'single_choice',
  options: opts(id, labels),
  allowOther,
  shuffle: false,
})
const multi = (
  id: string,
  title: string,
  labels: string[],
  extra: Partial<QuestionOf<'multiple_choice'>> = {},
): QuestionOf<'multiple_choice'> => ({
  ...base(id, title),
  type: 'multiple_choice',
  options: opts(id, labels),
  allowOther: false,
  shuffle: false,
  minSelected: null,
  maxSelected: null,
  ...extra,
})
const dropdown = (id: string, title: string, labels: string[]): QuestionOf<'dropdown'> => ({
  ...base(id, title),
  type: 'dropdown',
  options: opts(id, labels),
})
const rating = (
  id: string,
  title: string,
  scale: 'stars' | 'nps',
  lowLabel = '',
  highLabel = '',
): QuestionOf<'rating'> => ({ ...base(id, title), type: 'rating', scale, lowLabel, highLabel })

const rule = (
  id: string,
  questionId: string,
  when: Omit<Rule['when'], 'questionId'>,
  jumpTo: string,
): Rule => ({
  id: `r_${id}`,
  when: { questionId, ...when },
  then: { jumpTo },
})

const content = (
  questions: Question[],
  rules: Rule[],
  themeId: string,
  screens: Partial<DraftContent['screens']> = {},
): DraftContent => ({
  questions,
  rules,
  screens: { ...structuredClone(defaultScreens), ...screens },
  theme: theme(themeId),
})

const optionId = (q: { options: { id: string }[] }, i: number) => q.options[i]!.id
/** Weighted pick among a question's options, by index: [[0, 5], [1, 2], …]. */
const weightedOption = (r: Rng, q: { options: { id: string }[] }, weights: number[]) =>
  optionId(q, r.weighted(weights.map((w, i) => [i, w] as const)))

const firstNames = [
  'Ada',
  'Mehmet',
  'Elif',
  'Jonas',
  'Priya',
  'Lucas',
  'Zeynep',
  'Sofia',
  'Kenji',
  'Amara',
  'Noah',
  'Deniz',
  'Maya',
  'Omar',
  'Lena',
  'Can',
  'Isla',
  'Mateo',
  'Hana',
  'Leo',
]
const lastNames = [
  'Yılmaz',
  'Schmidt',
  'Patel',
  'García',
  'Kaya',
  'Nakamura',
  'Okafor',
  'Rossi',
  'Demir',
  'Novak',
  'Silva',
  'Aydın',
  'Berg',
  'Haddad',
  'Moreau',
]
const person = (r: Rng) => {
  const first = r.pick(firstNames)
  const last = r.pick(lastNames)
  const ascii = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i')
  return {
    name: `${first} ${last}`,
    email: `${ascii(first)}.${ascii(last)}${r.int(1, 99)}@example.com`,
  }
}

const daysFromNow = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

// --- 1. Customer feedback: NPS with a logic jump ------------------------------------------

const cf = {
  nps: rating(
    'cfnps',
    'How likely are you to recommend Loop Coffee to a friend?',
    'nps',
    'Not likely',
    'Very likely',
  ),
  wrong: longText('cfwrong', 'Sorry to hear that. What went wrong?', false),
  likes: multi(
    'cflike',
    'What do you like most about us?',
    ['Coffee quality', 'Friendly staff', 'Cosy space', 'Fast service', 'Prices'],
    { allowOther: true },
  ),
  visits: single('cfvisit', 'How often do you visit?', [
    'Every day',
    'A few times a week',
    'About once a week',
    'Less often',
  ]),
  stars: rating('cfstar', 'How was your last visit?', 'stars'),
  more: longText('cfmore', 'Anything else you’d like to tell us?', false),
  email: email('cfmail', 'Your email, if you’d like a reply', false),
}

const customerFeedback: DemoForm = {
  title: 'Customer feedback',
  responses: 86,
  completion: 0.84,
  ageDays: 60,
  content: content(
    Object.values(cf),
    // Happy customers skip "what went wrong".
    [rule('cfhappy', cf.nps.id, { operator: 'gte', value: 7 }, cf.likes.id)],
    'bloom',
    {
      welcome: {
        enabled: true,
        title: 'How was your coffee?',
        description: 'Six quick questions. It takes about a minute.',
        buttonLabel: 'Let’s go',
      },
      thankYou: {
        title: 'Thank you!',
        description: 'Your next flat white is on us. Show this screen at the counter.',
      },
    },
  ),
  answer: (r) => {
    const nps = r.weighted([
      [10, 22],
      [9, 20],
      [8, 16],
      [7, 10],
      [6, 6],
      [5, 5],
      [4, 3],
      [3, 3],
      [2, 2],
      [1, 1],
      [0, 2],
    ])
    const a: Answers = { [cf.nps.id]: nps }
    if (nps < 7 && r.chance(0.8)) {
      a[cf.wrong.id] = r.pick([
        'Waited almost 15 minutes for a latte on a quiet morning.',
        'My oat milk cappuccino was lukewarm.',
        'Too loud to work in during the afternoon.',
        'Prices went up again and the cups got smaller.',
        'The barista got my order wrong twice.',
        'No free tables, and the Wi-Fi kept dropping.',
      ])
    }
    const likes = r.some([
      [0, 0.7],
      [1, 0.55],
      [2, 0.45],
      [3, 0.3],
      [4, 0.15],
    ] as const)
    a[cf.likes.id] = {
      optionIds: likes.map((i) => optionId(cf.likes, i)),
      ...(r.chance(0.08) && { other: r.pick(['The pastries', 'Dog friendly', 'Good music']) }),
    }
    a[cf.visits.id] = { optionId: weightedOption(r, cf.visits, [3, 6, 5, 4]) }
    a[cf.stars.id] = Math.max(1, Math.min(5, Math.round(nps / 2 + r.int(-1, 1))))
    if (r.chance(0.35)) {
      a[cf.more.id] = r.pick([
        'Please bring back the cardamom bun!',
        'Would love more plant-based snacks.',
        'Best coffee in the neighbourhood, keep it up.',
        'A loyalty card would be great.',
        'Can you open a bit earlier on weekdays?',
        'The new seasonal blend is fantastic.',
        'More power outlets near the window seats, please.',
      ])
    }
    if (r.chance(0.25)) a[cf.email.id] = person(r).email
    return a
  },
}

// --- 2. Event sign-up: yes/no logic, dropdown, a pick limit -------------------------------

const ev = {
  name: shortText('evname', 'What’s your name?'),
  email: email('evmail', 'Your email, for the calendar invite'),
  inPerson: {
    ...base('evhere', 'Will you join us in person?'),
    type: 'yes_no',
  } as QuestionOf<'yes_no'>,
  diet: single(
    'evdiet',
    'Any dietary needs for the dinner?',
    ['None', 'Vegetarian', 'Vegan', 'Gluten-free'],
    true,
  ),
  talks: multi(
    'evtalk',
    'Which talks are you most excited about?',
    [
      'Design systems at scale',
      'Motion that feels right',
      'Accessible forms',
      'AI in the design process',
      'From sketch to prototype',
    ],
    { maxSelected: 3 },
  ),
  role: dropdown('evrole', 'What best describes you?', [
    'Designer',
    'Engineer',
    'Product manager',
    'Researcher',
    'Student',
    'Founder',
  ]),
  first: {
    ...base('evfirst', 'Is this your first meetup with us?'),
    type: 'yes_no',
  } as QuestionOf<'yes_no'>,
}

const eventSignup: DemoForm = {
  title: 'Design meetup: spring edition',
  responses: 58,
  completion: 0.9,
  ageDays: 24,
  content: content(
    Object.values(ev),
    // Joining online: no dinner, so skip the dietary question.
    [rule('evonline', ev.inPerson.id, { operator: 'is', value: false }, ev.talks.id)],
    'ocean',
    {
      thankYou: {
        title: 'You’re on the list!',
        description: 'We’ll email the details a week before.',
      },
    },
  ),
  answer: (r) => {
    const p = person(r)
    const here = r.chance(0.72)
    const a: Answers = { [ev.name.id]: p.name, [ev.email.id]: p.email, [ev.inPerson.id]: here }
    if (here) {
      a[ev.diet.id] = r.chance(0.04)
        ? { other: r.pick(['No nuts, please', 'Halal']) }
        : { optionId: weightedOption(r, ev.diet, [12, 6, 3, 2]) }
    }
    const talks = r
      .some([
        [0, 0.5],
        [1, 0.45],
        [2, 0.4],
        [3, 0.6],
        [4, 0.3],
      ] as const)
      .slice(0, 3)
    a[ev.talks.id] = { optionIds: talks.map((i) => optionId(ev.talks, i)) }
    a[ev.role.id] = weightedOption(r, ev.role, [9, 7, 4, 2, 3, 2])
    a[ev.first.id] = r.chance(0.4)
    return a
  },
}

// --- 3. Job application: numbers, dates, links --------------------------------------------

const job = {
  name: shortText('jbname', 'Full name'),
  email: email('jbmail', 'Email'),
  years: {
    ...base('jbyear', 'How many years have you worked with React?'),
    type: 'number',
    min: 0,
    max: 40,
    integer: true,
  } as QuestionOf<'number'>,
  where: single('jbwhere', 'Where would you like to work?', ['Remote', 'Hybrid', 'In the office']),
  start: { ...base('jbstart', 'Earliest start date'), type: 'date' } as QuestionOf<'date'>,
  link: shortText('jblink', 'Link to your portfolio or GitHub', false),
  why: longText('jbwhy', 'Why do you want to join us?'),
}

const jobApplication: DemoForm = {
  title: 'Frontend developer application',
  responses: 34,
  completion: 0.76,
  ageDays: 18,
  content: content(Object.values(job), [], 'plum', {
    welcome: {
      enabled: true,
      title: 'Join our product team',
      description:
        'We’re hiring a frontend developer who cares about the details. Takes about 5 minutes.',
      buttonLabel: 'Apply',
    },
    thankYou: {
      title: 'Application received',
      description: 'We reply to everyone within two weeks.',
    },
  }),
  answer: (r) => {
    const p = person(r)
    const handle = p.email.split('@')[0]!.replace(/\d+$/, '').replace('.', '')
    const a: Answers = {
      [job.name.id]: p.name,
      [job.email.id]: p.email,
      [job.years.id]: r.weighted([
        [1, 3],
        [2, 5],
        [3, 6],
        [4, 5],
        [5, 4],
        [6, 3],
        [8, 2],
        [10, 1],
      ]),
      [job.where.id]: { optionId: weightedOption(r, job.where, [6, 5, 1]) },
      [job.start.id]: daysFromNow(r.int(14, 90)),
      [job.why.id]: r.pick([
        'I’ve used your product for two years and I keep noticing small things I’d love to polish.',
        'I want to work somewhere that treats accessibility as a feature, not an afterthought.',
        'Your engineering blog post on form performance was the reason I applied.',
        'I enjoy the space between design and code, and this role sits right there.',
        'Looking for a smaller team where I can own features end to end.',
        'I care a lot about animation and interaction details, and your app shows that you do too.',
      ]),
    }
    if (r.chance(0.8)) a[job.link.id] = `https://github.com/${handle}`
    return a
  },
}

// --- 4. Product research: dropdown, stars, NPS ---------------------------------------------

const pr = {
  usage: single('pruse', 'How often do you use Notely?', [
    'Every day',
    'A few times a week',
    'A few times a month',
    'Rarely',
  ]),
  features: multi('prfeat', 'Which features do you use?', [
    'Quick notes',
    'Checklists',
    'Shared notebooks',
    'Web clipper',
    'Reminders',
    'Search',
  ]),
  next: dropdown('prnext', 'What should we build next?', [
    'Offline mode',
    'Calendar sync',
    'Team spaces',
    'Handwriting',
    'Better export',
  ]),
  price: rating(
    'prprice',
    'How do you feel about the price?',
    'stars',
    'Too expensive',
    'Great value',
  ),
  nps: rating('prnps', 'How likely are you to recommend Notely?', 'nps'),
  better: longText('prbetter', 'What’s one thing we could do better?', false),
}

const productResearch: DemoForm = {
  title: 'Product research: what next?',
  responses: 112,
  completion: 0.81,
  ageDays: 40,
  content: content(Object.values(pr), [], 'midnight'),
  answer: (r) => {
    const a: Answers = {
      [pr.usage.id]: { optionId: weightedOption(r, pr.usage, [7, 6, 3, 1]) },
      [pr.features.id]: {
        optionIds: r
          .some([
            [0, 0.85],
            [1, 0.6],
            [2, 0.3],
            [3, 0.25],
            [4, 0.45],
            [5, 0.7],
          ] as const)
          .map((i) => optionId(pr.features, i)),
      },
      [pr.next.id]: weightedOption(r, pr.next, [9, 6, 4, 2, 3]),
      [pr.price.id]: r.weighted([
        [1, 1],
        [2, 3],
        [3, 6],
        [4, 7],
        [5, 4],
      ]),
      [pr.nps.id]: r.weighted([
        [10, 14],
        [9, 16],
        [8, 18],
        [7, 14],
        [6, 8],
        [5, 6],
        [4, 3],
        [3, 2],
        [2, 1],
        [1, 1],
        [0, 1],
      ]),
    }
    if (r.chance(0.45)) {
      a[pr.better.id] = r.pick([
        'Sync between phone and laptop is sometimes slow.',
        'Let me set a default notebook for quick notes.',
        'The search should find words inside images.',
        'Dark mode on the web app, please!',
        'Markdown shortcuts would save me a lot of time.',
        'Sharing with people who don’t have an account.',
        'An easier way to move many notes at once.',
        'Honestly it’s great. Just keep it fast.',
      ])
    }
    return a
  },
}

export const demoForms: DemoForm[] = [
  customerFeedback,
  productResearch,
  eventSignup,
  jobApplication,
]
