import { useEffect, useMemo, type ReactNode } from 'react'
import { defaultTheme, type Theme } from '@formbloom/shared'
import { cn } from '@/lib/cn'
import { loadThemeFont, themeStyle } from './themeStyle'

/** Wraps a form in its theme. Used by the public fill page and the builder's preview. */
export function FormTheme({
  theme,
  children,
  className,
}: {
  theme?: Theme
  children: ReactNode
  className?: string
}) {
  const t = useMemo(() => theme ?? defaultTheme(), [theme])
  const style = useMemo(() => themeStyle(t), [t])
  useEffect(() => loadThemeFont(t.font), [t.font])
  return (
    <div style={style} className={cn('text-(--f-text)', className)}>
      {children}
    </div>
  )
}
