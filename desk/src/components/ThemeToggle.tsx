import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../lib/theme'

/** Same size in both themes, so nothing around it moves when the theme changes. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const [theme, toggle] = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" onClick={toggle} title={`Switch to ${next} theme`} aria-label={`Switch to ${next} theme`}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-ink/10 text-muted transition-colors hover:border-ink/30 hover:bg-ink/[0.07] hover:text-fg ${className}`}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}