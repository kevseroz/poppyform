export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse
          key={r}
          cx="13"
          cy="7.5"
          rx="4"
          ry="5.5"
          fill="var(--accent)"
          opacity="0.85"
          transform={`rotate(${r} 13 13)`}
        />
      ))}
      <circle cx="13" cy="13" r="3.2" fill="var(--bg)" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-lg font-semibold">
      <LogoMark />
      Poppyform
    </span>
  )
}
