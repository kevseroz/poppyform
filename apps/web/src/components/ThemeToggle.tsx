import { useTheme } from '@/lib/theme'
import { Button } from './ui/Button'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <Button variant="ghost" size="sm" onClick={toggle}>
      {theme === 'dark' ? 'Light mode' : 'Dark mode'}
    </Button>
  )
}
