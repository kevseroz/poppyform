import { useEffect, useMemo, type ReactNode } from 'react'
import { defaultTheme, dirOf, type Locale, type Theme } from '@poppyform/shared'
import { cn } from '@/lib/cn'
import { loadThemeFont, themeStyle } from './themeStyle'

/** Wraps a form in its theme. Used by the public fill page and the builder's preview. */
export function FormTheme({
  theme,
  children,
  className,
  lang,
}: {
  theme?: Theme
  children: ReactNode
  className?: string
  /** The form's language, when it isn't the page's: screen readers and hyphenation use it. */
  lang?: Locale
}) {
  const t = useMemo(() => theme ?? defaultTheme(), [theme])
  const style = useMemo(() => themeStyle(t), [t])
  useEffect(() => loadThemeFont(t.font), [t.font])
  return (
    <div
      style={style}
      lang={lang}
      // A form in Arabic reads right to left even inside an English page, and the other way round.
      dir={lang && dirOf(lang)}
      className={cn('text-(--f-text)', className)}
    >
      {children}
    </div>
  )
}
