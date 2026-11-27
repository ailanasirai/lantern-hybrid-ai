import { useEffect } from 'react'

type Map = Record<string, (e: KeyboardEvent) => void>

/** Single-key shortcuts. Ignored while typing (Esc blurs the field). */
export function useHotkeys(map: Map, deps: unknown[]) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
      if (typing) { if (e.key === 'Escape') t!.blur(); return }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const fn = map[e.key]
      if (fn) { e.preventDefault(); fn(e) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
}