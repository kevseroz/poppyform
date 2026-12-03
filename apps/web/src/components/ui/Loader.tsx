import { cn } from '@/lib/cn'

const PETALS = [0, 72, 144, 216, 288]

/**
 * The Poppyform flower as a loader: its five petals bloom in one by one, then fade.
 * Colour comes from `currentColor`, so it fits buttons and themed forms alike.
 * inline: inside something that already says it's busy (a button with aria-busy), so it's
 * hidden from screen readers instead of announcing "Loading" itself.
 */
export function Loader({
  size = 28,
  label = 'Loading',
  inline = false,
  className,
}: {
  size?: number
  label?: string
  inline?: boolean
  className?: string
}) {
  const flower = (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden className="shrink-0">
      {PETALS.map((r, i) => (
        <g key={r} transform={`rotate(${r} 13 13)`}>
          <ellipse
            className="bloom-petal"
            style={{ animationDelay: `${i * 0.16}s` }}
            cx="13"
            cy="7"
            rx="3.8"
            ry="4.6"
            fill="currentColor"
            opacity="0.9"
          />
        </g>
      ))}
    </svg>
  )
  if (inline) return <span className={cn('inline-flex', className)}>{flower}</span>
  return (
    // The app's accent unless a colour is passed (a themed form uses its own).
    <output aria-label={label} className={cn('inline-flex', className ?? 'text-accent')}>
      {flower}
    </output>
  )
}
