import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'

const swatches = [
  'bg',
  'surface',
  'surface-muted',
  'border',
  'text',
  'text-muted',
  'accent',
  'success',
  'warning',
  'danger',
] as const

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function DesignSystem() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
      <header className="flex h-16 items-center justify-between">
        <Link
          to="/"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex flex-col gap-12 pt-6">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-[-0.02em]">Base components</h1>
          <p className="mt-1.5 text-text-muted">
            The Bloom look. Decisions are in <code>docs/design.md</code>.
          </p>
        </div>

        <Section title="Type">
          <div className="flex flex-col gap-2">
            <p className="font-display text-4xl font-bold tracking-[-0.02em]">
              Bricolage Grotesque, headings
            </p>
            <p className="font-display text-2xl font-semibold tabular-nums">12,480 responses</p>
            <p className="max-w-prose">
              Figtree for body text and controls. Şimdi Türkçe karakterler: ğüşıöç ĞÜŞİÖÇ.
            </p>
          </div>
        </Section>

        <Section title="Colors">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {swatches.map((name) => (
              <div key={name} className="flex flex-col gap-1.5">
                <div
                  className="h-12 rounded-xl border border-border"
                  style={{ background: `var(--${name})` }}
                />
                <span className="font-mono text-xs text-text-muted">{name}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Publish</Button>
            <Button variant="secondary">Preview</Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="danger">Delete form</Button>
            <Button loading>Saving</Button>
            <Button disabled>Disabled</Button>
            <Button size="sm">Small</Button>
          </div>
        </Section>

        <Section title="Inputs">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Form title" placeholder="Customer feedback" />
            <Input label="Email" type="email" hint="We’ll send new responses here." />
            <Input
              label="Link"
              defaultValue="my form"
              error="Use only letters, numbers and dashes."
            />
            <Input label="Disabled" disabled defaultValue="Can’t edit" />
          </div>
        </Section>

        <Section title="Status">
          <div className="flex flex-wrap gap-2">
            <Badge tone="success">Published</Badge>
            <Badge tone="warning">Draft</Badge>
            <Badge tone="neutral">Archived</Badge>
            <Badge tone="danger">Failed</Badge>
          </div>
        </Section>

        <Section title="Card">
          <Card className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold">Event sign-up</p>
              <p className="text-sm text-text-muted">42 responses · edited 2 h ago</p>
            </div>
            <Badge tone="success">Published</Badge>
          </Card>
        </Section>
      </main>
    </div>
  )
}
