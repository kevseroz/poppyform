import { Link } from 'react-router'
import { ThemeToggle } from '@/components/ThemeToggle'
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
  'danger',
  'success',
] as const

export function DesignSystem() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-12">
      <header className="flex items-center justify-between">
        <div>
          <Link to="/" className="text-sm text-text-muted hover:text-text">
            ← Formbloom
          </Link>
          <h1 className="mt-1 text-2xl font-semibold">Base components</h1>
        </div>
        <ThemeToggle />
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-text-muted">Colors</h2>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {swatches.map((name) => (
            <div key={name} className="flex flex-col gap-1.5">
              <div
                className="h-12 rounded-lg border border-border"
                style={{ background: `var(--${name})` }}
              />
              <span className="font-mono text-xs text-text-muted">{name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-text-muted">Buttons</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Publish</Button>
          <Button variant="secondary">Preview</Button>
          <Button variant="ghost">Cancel</Button>
          <Button variant="danger">Delete form</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-text-muted">Inputs</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Form title" placeholder="Customer feedback" />
          <Input label="Email" type="email" hint="We'll send new responses here." />
          <Input
            label="Slug"
            defaultValue="my form"
            error="Use only letters, numbers and dashes."
          />
          <Input label="Disabled" disabled defaultValue="Can't edit" />
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-text-muted">Card</h2>
        <Card className="flex items-center justify-between">
          <div>
            <p className="font-medium">Event sign-up</p>
            <p className="text-sm text-text-muted">42 responses · edited 2 hours ago</p>
          </div>
          <span className="rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium">
            Published
          </span>
        </Card>
      </section>
    </main>
  )
}
