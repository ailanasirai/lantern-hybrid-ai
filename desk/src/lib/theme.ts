import { useSyncExternalStore } from 'react'

export type Theme = 'dark' | 'light'
const KEY = 'lantern-desk-theme'
const listeners = new Set<() => void>()

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  try { localStorage.setItem(KEY, t) } catch { /* ignore */ }
  listeners.forEach((l) => l())
}

export function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(
    (l) => { listeners.add(l); return () => { listeners.delete(l) } },
    getTheme,
    () => 'dark' as Theme,
  )
  return [theme, () => setTheme(theme === 'dark' ? 'light' : 'dark')]
}