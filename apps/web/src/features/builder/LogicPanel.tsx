import {
  END,
  operatorInfo,
  operatorsFor,
  questionTypeLabel,
  type Question,
  type Rule,
  type RuleOperator,
} from '@poppyform/shared'
import { Button } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Select'
import { cn } from '@/lib/cn'
import { defaultRuleValue } from './factory'
import { useBuilder } from './store'
import { useLogicIssues } from './useLogicIssues'

const control =
  'h-10 min-w-0 rounded-xl border border-border bg-surface px-3 text-base text-text focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring sm:text-sm'
const iconButton =
  'grid size-8 shrink-0 place-items-center rounded-lg text-text-muted hover:bg-surface-muted hover:text-text focus-visible:outline-2 focus-visible:outline-ring disabled:invisible'

const short = (text: string, max = 48) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const titleOf = (q: Question, n: number) => `${n}. ${short(q.title || 'Untitled question')}`

function ValueInput({ q, rule }: { q: Question; rule: Rule }) {
  const updateRule = useBuilder((s) => s.updateRule)
  const info = operatorInfo(q.type, rule.when.operator)
  const value = rule.when.value
  const set = (v: Rule['when']['value'], group?: string) =>
    updateRule(rule.id, { value: v }, undefined, group)
  const label = 'Value'

  switch (info?.value) {
    case 'option':
      return (
        <Dropdown
          aria-label={label}
          className="flex-1"
          // A deleted option shows the placeholder, so the rule visibly needs a new pick.
          value={
            typeof value === 'string' && 'options' in q && q.options.some((o) => o.id === value)
              ? value
              : ''
          }
          placeholder="Pick an option"
          onChange={(v) => set(v)}
          options={
            'options' in q
              ? q.options.map((o, i) => ({
                  value: o.id,
                  label: short(o.label || `Option ${i + 1}`, 40),
                }))
              : []
          }
        />
      )
    case 'boolean':
      return (
        <Dropdown
          aria-label={label}
          className="flex-1"
          value={String(value)}
          onChange={(v) => set(v === 'true')}
          options={[
            { value: 'true', label: 'Yes' },
            { value: 'false', label: 'No' },
          ]}
        />
      )
    case 'number':
      return (
        <input
          aria-label={label}
          type="number"
          className={cn(control, 'w-24')}
          value={typeof value === 'number' ? value : ''}
          onChange={(e) => e.target.value !== '' && set(e.target.valueAsNumber, 'value')}
        />
      )
    case 'text':
      return (
        <input
          aria-label={label}
          className={cn(control, 'flex-1')}
          placeholder="Type a word or phrase"
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => set(e.target.value, 'value')}
        />
      )
    case 'date':
      return (
        <input
          aria-label={label}
          type="date"
          className={cn(control, 'flex-1')}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => e.target.value && set(e.target.value)}
        />
      )
    default:
      return null
  }
}

function RuleRow({
  q,
  rule,
  index,
  count,
  later,
  questions,
  problem,
  warning,
}: {
  q: Question
  rule: Rule
  index: number
  count: number
  later: { q: Question; n: number }[]
  questions: Question[]
  problem?: string
  warning?: string
}) {
  const updateRule = useBuilder((s) => s.updateRule)
  const removeRule = useBuilder((s) => s.removeRule)
  const moveRule = useBuilder((s) => s.moveRule)
  const operators = operatorsFor(q.type)
  const known = operators.some((o) => o.operator === rule.when.operator)
  const target = rule.then.jumpTo
  const targetValid = target === END || later.some((l) => l.q.id === target)
  const targetIndex = questions.findIndex((x) => x.id === target)

  return (
    <li
      aria-label={`Rule ${index + 1}`}
      className={cn(
        'flex flex-col gap-2 rounded-2xl border p-3',
        problem
          ? 'border-danger/50 bg-danger-soft/40'
          : warning
            ? 'border-warning/50 bg-warning-soft/40'
            : 'border-border bg-surface',
      )}
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-text-muted">If the answer</span>
        <Dropdown
          aria-label="Condition"
          className="min-w-32"
          value={known ? rule.when.operator : ''}
          placeholder="Pick a condition"
          options={operators.map((o) => ({ value: o.operator, label: o.label }))}
          onChange={(v) => {
            const operator = v as RuleOperator
            const kind = operators.find((o) => o.operator === operator)?.value ?? 'none'
            const oldKind = operatorInfo(q.type, rule.when.operator)?.value
            // Keep the value when the kind of value stays the same (is → is not).
            updateRule(rule.id, {
              operator,
              ...(kind !== oldKind && { value: defaultRuleValue(q, kind) }),
            })
          }}
        />
        <ValueInput q={q} rule={rule} />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-text-muted">go to</span>
        <Dropdown
          aria-label="Go to"
          className="flex-1"
          value={target}
          onChange={(v) => updateRule(rule.id, {}, { jumpTo: v })}
          options={[
            // A broken target stays visible (and unselectable) so the owner sees what's wrong.
            ...(targetValid
              ? []
              : [
                  {
                    value: target,
                    label:
                      targetIndex === -1
                        ? '⚠ A deleted question'
                        : `⚠ Question ${targetIndex + 1} (earlier)`,
                    disabled: true,
                  },
                ]),
            ...later.map(({ q: t, n }) => ({ value: t.id, label: titleOf(t, n) })),
            { value: END, label: 'End of form (thank-you screen)' },
          ]}
        />
        <span className="flex">
          <button
            type="button"
            className={iconButton}
            aria-label="Check this rule earlier"
            disabled={index === 0}
            onClick={() => moveRule(rule.id, -1)}
          >
            ↑
          </button>
          <button
            type="button"
            className={iconButton}
            aria-label="Check this rule later"
            disabled={index === count - 1}
            onClick={() => moveRule(rule.id, 1)}
          >
            ↓
          </button>
          <button
            type="button"
            className={cn(iconButton, 'text-lg')}
            aria-label="Delete rule"
            onClick={() => removeRule(rule.id)}
          >
            ×
          </button>
        </span>
      </div>
      {problem && (
        <p className="text-sm font-medium text-danger">
          <span aria-hidden>! </span>
          {problem}
        </p>
      )}
      {warning && (
        <p className="text-sm font-medium text-pretty text-warning">
          <span aria-hidden>! </span>
          {warning}
        </p>
      )}
    </li>
  )
}

/** A question that splits into two paths: what logic does. */
function BranchIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="18" cy="12" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <path d="M6 7.5v9" />
      <path d="M6 9c0 2 1.5 3 4 3h5.5" />
    </svg>
  )
}

export function LogicPanel({ onOpenQuestions }: { onOpenQuestions: () => void }) {
  const draft = useBuilder((s) => s.draft)
  const addRule = useBuilder((s) => s.addRule)
  const { problems, warnings } = useLogicIssues()
  const { questions, rules } = draft

  if (questions.length < 2) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
        <div className="flex flex-col items-center rounded-3xl border border-border bg-surface px-6 py-10 text-center shadow-card sm:px-10">
          <span
            aria-hidden
            className="grid size-12 place-items-center rounded-2xl bg-accent/12 text-accent"
          >
            <BranchIcon />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold text-balance">
            Logic needs two questions
          </h2>
          <p className="mt-2 max-w-sm text-pretty text-text-muted">
            Rules send people to a later question based on their answer, like skipping “What went
            wrong?” for happy customers.{' '}
            {questions.length === 0
              ? 'Add a couple of questions first.'
              : 'Add one more question first.'}
          </p>
          <Button className="mt-6" onClick={onOpenQuestions}>
            Go to questions
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <div>
        <h2 className="font-display text-2xl font-semibold">Logic</h2>
        <p className="mt-1.5 max-w-prose text-pretty text-text-muted">
          After each question, its rules are checked from top to bottom and the first one that
          matches decides where to go. Rules only jump forward, so nobody gets stuck in a loop.
        </p>
      </div>

      <ol className="flex flex-col gap-4">
        {questions.map((q, i) => {
          const own = rules.filter((r) => r.when.questionId === q.id)
          const later = questions.slice(i + 1).map((t, k) => ({ q: t, n: i + k + 2 }))
          const nextQ = questions[i + 1]
          const isLast = !nextQ
          return (
            <li key={q.id} className="rounded-3xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="min-w-0 font-medium break-words">
                  <span className="mr-2 font-display text-text-muted tabular-nums">{i + 1}</span>
                  {q.title || <span className="text-text-muted">Untitled question</span>}
                </h3>
                <span className="shrink-0 text-xs text-text-muted">
                  {questionTypeLabel[q.type]}
                </span>
              </div>

              {own.length > 0 && (
                <ol className="mt-3 flex flex-col gap-2">
                  {own.map((rule, k) => (
                    <RuleRow
                      key={rule.id}
                      q={q}
                      rule={rule}
                      index={k}
                      count={own.length}
                      later={later}
                      questions={questions}
                      problem={problems.get(rule.id)}
                      warning={warnings.get(rule.id)}
                    />
                  ))}
                </ol>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-text-muted">
                  {own.length ? 'Otherwise' : 'Everyone'} goes to{' '}
                  <span className="font-medium text-text">
                    {isLast ? 'the end of the form' : titleOf(nextQ, i + 2)}
                  </span>
                </p>
                {!isLast && (
                  <Button variant="secondary" size="sm" onClick={() => addRule(q.id)}>
                    + Add rule
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
