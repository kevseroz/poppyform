import {
  date,
  dropdown,
  email,
  formContent,
  longText,
  multi,
  number,
  rating,
  rule,
  shortText,
  single,
  yesNo,
} from './build'
import { END, type DraftContent } from './content'

/**
 * Ready-made forms to start from. Picking one creates an ordinary draft with a copy of
 * its content, so everything in it can be changed. Templates with `months` are seasonal:
 * they're shown first while in season and with the rest otherwise.
 */
export type FormTemplate = {
  id: string
  title: string
  description: string
  /** Months (1–12) when the template is in season. Absent: useful all year. */
  months?: number[]
  content: DraftContent
}

// --- In season around December and the New Year ----------------------------------------

const rsvp = {
  name: shortText('rsvpname', 'What’s your name?'),
  coming: yesNo('rsvpcome', 'Can you make it?'),
  guests: number('rsvpguest', 'How many guests are you bringing?', {
    description: 'Not counting you. Enter 0 if it’s just you.',
    min: 0,
    max: 5,
    integer: true,
  }),
  food: multi(
    'rsvpfood',
    'Any dietary needs?',
    ['None', 'Vegetarian', 'Vegan', 'Gluten-free', 'Nut allergy'],
    { allowOther: true },
  ),
  song: shortText('rsvpsong', 'One song that has to be on the playlist?', {
    required: false,
    placeholder: 'Artist – song',
  }),
  email: email('rsvpmail', 'Your email, for the reminder'),
}

const holidayParty: FormTemplate = {
  id: 'holiday-party-rsvp',
  title: 'Holiday party RSVP',
  description: 'Who’s coming, how many guests, food needs and a song for the playlist.',
  months: [11, 12],
  content: formContent(
    Object.values(rsvp),
    // Can't come: nothing else to ask.
    [rule('rsvpnope', rsvp.coming.id, { operator: 'is', value: false }, END)],
    'poppy',
    {
      welcome: {
        enabled: true,
        title: 'You’re invited to our holiday party',
        description:
          'Food, music and good company to close out the year. Let us know if you can make it.',
        buttonLabel: 'RSVP',
      },
      thankYou: {
        title: 'Thanks for letting us know!',
        description: 'If you’re coming, we’ll email the details a week before.',
      },
    },
  ),
}

const santa = {
  name: shortText('santaname', 'Your name'),
  email: email('santamail', 'Your email', { description: 'This is where your match arrives.' }),
  budget: single('santabudget', 'What budget feels right?', ['Up to $15', '$15–25', '$25–40']),
  likes: longText('santalike', 'A few things you love', {
    description: 'Hobbies, colours, snacks, books: anything that helps your Secret Santa.',
  }),
  nope: longText('santanope', 'Anything you’d rather not get?', { required: false }),
}

const secretSanta: FormTemplate = {
  id: 'secret-santa',
  title: 'Secret Santa sign-up',
  description: 'Names, a budget everyone agrees on, and gift ideas for whoever draws you.',
  months: [11, 12],
  content: formContent(Object.values(santa), [], 'rose', {
    welcome: {
      enabled: true,
      title: 'Secret Santa is on',
      description:
        'Sign up and we’ll draw names next week. Everyone gets an email with their match.',
      buttonLabel: 'Join in',
    },
    thankYou: {
      title: 'You’re in!',
      description: 'Watch your inbox for your match, and keep it a secret.',
    },
  }),
}

const team = {
  year: rating('teamyear', 'How would you rate this year at work overall?', 'stars'),
  load: single('teamload', 'How was your workload most of the year?', [
    'Too light',
    'About right',
    'Too heavy',
  ]),
  keep: longText('teamkeep', 'What’s one thing we should keep doing?'),
  change: longText('teamchange', 'What’s one thing we should change next year?'),
  enps: rating('teamenps', 'How likely are you to recommend working here to a friend?', 'nps', {
    lowLabel: 'Not likely',
    highLabel: 'Very likely',
  }),
  more: longText('teammore', 'Anything else on your mind?', { required: false }),
}

const teamFeedback: FormTemplate = {
  id: 'year-end-team-feedback',
  title: 'Year-end team check-in',
  description: 'An anonymous look back: workload, what to keep, what to change, team NPS.',
  months: [11, 12, 1],
  content: formContent(Object.values(team), [], 'sage', {
    welcome: {
      enabled: true,
      title: 'How was this year for you?',
      description:
        'Six short questions about the year behind us. It’s anonymous: we don’t ask your name.',
      buttonLabel: 'Start',
    },
    thankYou: {
      title: 'Thank you for being honest',
      description: 'We’ll share what we learned, and what we’ll change, in January.',
    },
  }),
}

const goals = {
  areas: multi(
    'goalarea',
    'Which parts of life do you want to focus on?',
    ['Health', 'Career', 'Learning', 'Relationships', 'Money', 'Creativity', 'Rest'],
    { description: 'Pick up to three.', maxSelected: 3 },
  ),
  main: longText('goalmain', 'What’s your main goal for next year?', {
    description: 'Make it specific: “run a 10k” beats “get fit”.',
  }),
  block: longText('goalblock', 'What could get in the way?'),
  plan: longText('goalplan', 'And what will you do when it does?'),
  sure: rating('goalsure', 'How confident do you feel right now?', 'stars', {
    lowLabel: 'Not yet',
    highLabel: 'Very',
  }),
  check: date('goalcheck', 'When will you check in on your progress?'),
}

const newYearGoals: FormTemplate = {
  id: 'new-year-goals',
  title: 'New Year goals',
  description: 'A guided page for next year’s goals, what could stop you and a check-in date.',
  months: [12, 1],
  content: formContent(Object.values(goals), [], 'lilac', {
    welcome: {
      enabled: true,
      title: 'Plan your next year',
      description: 'Write your goals down and pick a day to check in. That alone puts you ahead.',
      buttonLabel: 'Let’s plan',
    },
    thankYou: {
      title: 'Here’s to a good year',
      description: 'Come back on your check-in day and see how far you’ve come.',
    },
  }),
}

const cs = {
  nps: rating('csnps', 'How likely are you to recommend us to a friend?', 'nps', {
    lowLabel: 'Not likely',
    highLabel: 'Very likely',
  }),
  wrong: longText('cswrong', 'Sorry to hear that. What went wrong?', { required: false }),
  good: multi(
    'csgood',
    'What did we do well this year?',
    ['Product quality', 'Customer support', 'Prices', 'Delivery', 'Communication'],
    { allowOther: true },
  ),
  wish: longText('cswish', 'What’s one thing you’d like from us next year?', { required: false }),
  email: email('csmail', 'Your email, if you’d like a reply', { required: false }),
}

const customerSurvey: FormTemplate = {
  id: 'year-end-customer-survey',
  title: 'Year-end customer survey',
  description: 'NPS with a follow-up only for unhappy customers, plus wishes for next year.',
  months: [11, 12, 1],
  content: formContent(
    Object.values(cs),
    // Happy customers skip "what went wrong".
    [rule('cshappy', cs.nps.id, { operator: 'gte', value: 7 }, cs.good.id)],
    'bloom',
    {
      welcome: {
        enabled: true,
        title: 'Thanks for a great year',
        description: 'Help us make next year even better. Five questions, about two minutes.',
        buttonLabel: 'Start',
      },
      thankYou: {
        title: 'Thank you!',
        description: 'We read every answer. Happy holidays from all of us.',
      },
    },
  ),
}

// --- Useful all year ---------------------------------------------------------------------

const ef = {
  stars: rating('efstar', 'How would you rate the event overall?', 'stars'),
  better: longText('efbetter', 'What could we have done better?', { required: false }),
  liked: multi(
    'efliked',
    'What did you enjoy most?',
    ['The talks', 'Meeting people', 'The venue', 'Food and drinks', 'Workshops'],
    { allowOther: true },
  ),
  again: yesNo('efagain', 'Would you come to our next event?'),
  more: longText('efmore', 'Any other thoughts?', { required: false }),
}

const eventFeedback: FormTemplate = {
  id: 'event-feedback',
  title: 'Event feedback',
  description: 'A star rating, what people enjoyed, and a follow-up only for low ratings.',
  content: formContent(
    Object.values(ef),
    // Four or five stars: skip "what could we have done better".
    [rule('efgood', ef.stars.id, { operator: 'gte', value: 4 }, ef.liked.id)],
    'sunflower',
    {
      thankYou: {
        title: 'Thanks for coming!',
        description: 'Your feedback shapes the next one.',
      },
    },
  ),
}

const contact = {
  name: shortText('ctname', 'What’s your name?'),
  email: email('ctmail', 'Your email', { description: 'So we can reply.' }),
  topic: dropdown('cttopic', 'What’s it about?', [
    'A question',
    'Feedback',
    'Billing',
    'Partnership',
    'Something else',
  ]),
  message: longText('ctmsg', 'Your message'),
}

const contactForm: FormTemplate = {
  id: 'contact-form',
  title: 'Contact form',
  description: 'Name, email, topic and message. The classic, done nicely.',
  content: formContent(Object.values(contact), [], 'ocean', {
    thankYou: {
      title: 'Message sent',
      description: 'We usually reply within two working days.',
    },
  }),
}

const ws = {
  name: shortText('wsname', 'What’s your name?'),
  email: email('wsmail', 'Your email', { description: 'We’ll send the details here.' }),
  session: single('wssession', 'Which session works for you?', [
    'Tuesday morning',
    'Wednesday afternoon',
    'Saturday morning',
  ]),
  level: single('wslevel', 'How much experience do you have?', [
    'None yet',
    'A little',
    'Quite a lot',
  ]),
  access: yesNo('wsaccess', 'Do you need any accessibility support?'),
  help: longText('wshelp', 'What would help you take part?'),
  topics: longText('wstopic', 'Anything you’d like the host to cover?', { required: false }),
}

const workshopSignup: FormTemplate = {
  id: 'workshop-signup',
  title: 'Workshop sign-up',
  description: 'Pick a session and a level; support needs get a follow-up question.',
  content: formContent(
    Object.values(ws),
    // No support needed: skip "what would help".
    [rule('wsnohelp', ws.access.id, { operator: 'is', value: false }, ws.topics.id)],
    'daisy',
    {
      welcome: {
        enabled: true,
        title: 'Save your seat',
        description: 'Spots are limited. Tell us a little about you and pick a session.',
        buttonLabel: 'Sign up',
      },
      thankYou: {
        title: 'See you there!',
        description: 'We’ll email you the details and a calendar invite.',
      },
    },
  ),
}

const job = {
  name: shortText('jobname', 'Full name'),
  email: email('jobmail', 'Email'),
  where: single('jobwhere', 'Where would you like to work?', ['Remote', 'Hybrid', 'In the office']),
  years: number('jobyears', 'How many years of relevant experience do you have?', {
    min: 0,
    max: 50,
    integer: true,
  }),
  start: date('jobstart', 'Earliest start date'),
  link: shortText('joblink', 'Link to your CV, portfolio or LinkedIn', {
    placeholder: 'https://',
  }),
  why: longText('jobwhy', 'Why do you want to join us?'),
}

const jobApplication: FormTemplate = {
  id: 'job-application',
  title: 'Job application',
  description: 'Contact details, experience, start date, a link and a short motivation.',
  content: formContent(Object.values(job), [], 'plum', {
    welcome: {
      enabled: true,
      title: 'Join our team',
      description: 'It takes about five minutes, and we read every application.',
      buttonLabel: 'Apply',
    },
    thankYou: {
      title: 'Application received',
      description: 'We reply to everyone within two weeks.',
    },
  }),
}

const fr = {
  what: longText('frwhat', 'What would you like us to build?'),
  why: longText('frwhy', 'What problem would it solve for you?', { required: false }),
  need: single('frneed', 'How important is it to you?', [
    'Nice to have',
    'Important',
    'I can’t work without it',
  ]),
  contact: yesNo('frcontact', 'Can we contact you about it?'),
  email: email('frmail', 'What’s your email?'),
}

const featureRequest: FormTemplate = {
  id: 'feature-request',
  title: 'Feature request',
  description: 'What to build, why it matters, and an email only if they want a reply.',
  content: formContent(
    Object.values(fr),
    // No contact wanted: don't ask for an email.
    [rule('frnomail', fr.contact.id, { operator: 'is', value: false }, END)],
    'iris',
    {
      thankYou: {
        title: 'Thanks for the idea!',
        description: 'Every request is read by the people who build the product.',
      },
    },
  ),
}

export const FORM_TEMPLATES: FormTemplate[] = [
  holidayParty,
  secretSanta,
  teamFeedback,
  newYearGoals,
  customerSurvey,
  eventFeedback,
  contactForm,
  workshopSignup,
  jobApplication,
  featureRequest,
]

export const findTemplate = (id: string) => FORM_TEMPLATES.find((t) => t.id === id)

/** Templates for a given day: the ones in season first, then everything else. */
export function templatesFor(day: Date) {
  const month = day.getMonth() + 1
  const inSeason = (t: FormTemplate) => !!t.months?.includes(month)
  return {
    season: FORM_TEMPLATES.filter(inSeason),
    rest: FORM_TEMPLATES.filter((t) => !inSeason(t)),
  }
}
