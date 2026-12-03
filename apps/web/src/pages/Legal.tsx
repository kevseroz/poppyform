import type { ReactNode } from 'react'
import { AppHeader } from '@/components/AppHeader'
import { CONTACT_EMAIL, SiteFooter } from '@/components/SiteFooter'

const UPDATED = '3 December 2026'

const mail = (
  <a
    href={`mailto:${CONTACT_EMAIL}`}
    className="rounded-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
  >
    {CONTACT_EMAIL}
  </a>
)

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-prose flex-1 px-4 pt-8 pb-20 sm:px-6 lg:pt-14">
        <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-balance">{title}</h1>
        <p className="mt-2 text-sm text-text-muted">Last updated {UPDATED}</p>
        <div className="mt-10 flex flex-col gap-10">{children}</div>
      </main>
      <SiteFooter />
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-pretty">
      <h2 className="font-display text-xl font-semibold text-balance">{title}</h2>
      {children}
    </section>
  )
}

function List({ children }: { children: ReactNode }) {
  return <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-text-muted">{children}</ul>
}

export function Privacy() {
  return (
    <LegalPage title="Privacy">
      <p className="text-lg text-pretty text-text-muted">
        Poppyform collects as little as it can: what it needs to give you an account and keep your
        forms and their answers. No ads, no tracking, and nothing is sold.
      </p>

      <Section title="What we collect">
        <List>
          <li>
            <strong>Your account:</strong> your name, email address and password. The password is
            stored only as a one-way hash, so nobody can read it, including us.
          </li>
          <li>
            <strong>Your forms:</strong> the questions, settings and designs you create, and the
            responses they receive.
          </li>
          <li>
            <strong>When someone fills in a form:</strong> their answers, when they started and
            finished, and whether they used a phone or a computer. We don’t store their IP address,
            name or email unless the form asks for it.
          </li>
          <li>
            <strong>Technical data:</strong> to stop abuse, your IP address is checked for a short
            time against limits on sign-ins and submissions. It is kept in memory, not saved. Our
            hosting providers may keep short request logs.
          </li>
        </List>
      </Section>

      <Section title="Cookies and browser storage">
        <List>
          <li>
            One cookie keeps you logged in. It’s needed for the site to work, so there is no cookie
            banner.
          </li>
          <li>
            Your browser remembers light or dark mode. While you fill in a form, your answers are
            kept in that browser tab so a refresh doesn’t lose them, and they’re gone when the tab
            closes.
          </li>
          <li>No analytics, advertising or tracking cookies.</li>
        </List>
      </Section>

      <Section title="Why we use it">
        <p>
          Only to run Poppyform: to log you in, save your forms, collect responses and show you your
          results. We don’t send marketing emails and don’t share your data with anyone except the
          services below, which host Poppyform.
        </p>
      </Section>

      <Section title="Where it’s stored">
        <List>
          <li>
            <strong>Neon</strong> hosts the database, in Frankfurt, Germany.
          </li>
          <li>
            <strong>Render</strong> runs the server, in Frankfurt, Germany.
          </li>
          <li>
            <strong>Vercel</strong> serves the website, and <strong>Cloudflare</strong> manages the
            domain name. Their networks are worldwide, so requests may pass through other countries,
            under their own data protection terms.
          </li>
        </List>
      </Section>

      <Section title="How long we keep it">
        <List>
          <li>
            Your account and forms: until you delete them. Deleting your account (account menu →
            Delete account) removes your forms and all their responses straight away.
          </li>
          <li>Demo accounts: deleted automatically after 24 hours.</li>
          <li>
            Deleted data can stay for a short time in the database provider’s automatic backups,
            then disappears.
          </li>
        </List>
      </Section>

      <Section title="If you filled in someone’s form">
        <p>
          The person who made the form decides what it asks and what happens to the answers.
          Poppyform only stores them on their behalf. To see, change or delete your answers, contact
          the form’s owner. If you can’t reach them, write to {mail}.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          You can see, correct, export or delete your data. Most of it is in your account; for
          anything else, write to {mail} and we’ll answer within 30 days. You can also complain to
          your data protection authority (in Turkey, KVKK; in the EU, your country’s authority).
        </p>
      </Section>

      <Section title="Children">
        <p>Poppyform isn’t meant for children under 16, and they shouldn’t create an account.</p>
      </Section>

      <Section title="Changes">
        <p>
          If this page changes, the date at the top changes too. For a big change, we’ll say so on
          the site first.
        </p>
      </Section>

      <Section title="Contact">
        <p>Questions about privacy: {mail}.</p>
      </Section>
    </LegalPage>
  )
}

export function Terms() {
  return (
    <LegalPage title="Terms">
      <p className="text-lg text-pretty text-text-muted">
        The short version: Poppyform is free, provided as it is, and you’re responsible for the
        forms you make and how you use the answers.
      </p>

      <Section title="Using Poppyform">
        <List>
          <li>You need to be at least 16 to create an account.</li>
          <li>
            Keep your password to yourself. You’re responsible for what happens in your account.
          </li>
          <li>You can stop using Poppyform and delete your account at any time.</li>
        </List>
      </Section>

      <Section title="Your content">
        <p>
          Your forms and the responses they collect belong to you. We store and show them only to
          run the service. If you collect answers from people, tell them what you’re collecting and
          why, and follow the privacy laws that apply to you.
        </p>
      </Section>

      <Section title="Not allowed">
        <List>
          <li>Asking for passwords, bank card numbers or other login or payment details.</li>
          <li>Pretending to be another person or company, phishing, spam or scams.</li>
          <li>Illegal, hateful or harassing content.</li>
          <li>
            Collecting sensitive information (such as health data) without the person’s clear
            permission.
          </li>
          <li>Attacking, overloading or trying to break into the service.</li>
        </List>
        <p>Forms or accounts that break these rules can be removed without notice.</p>
      </Section>

      <Section title="No guarantees">
        <p>
          Poppyform is free and provided “as is”. We do our best to keep it running and your data
          safe, but we can’t promise it will always be available or free of errors. Keep your own
          copy of anything important (responses can be downloaded as CSV). As far as the law allows,
          we aren’t responsible for losses caused by using or not being able to use the service. The
          service may change or end; if it ends, we’ll give notice on the site so you can download
          your data.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          If these terms change, the date at the top changes too. Using Poppyform after that means
          you accept the new version.
        </p>
      </Section>

      <Section title="Contact">
        <p>Questions: {mail}.</p>
      </Section>
    </LegalPage>
  )
}
