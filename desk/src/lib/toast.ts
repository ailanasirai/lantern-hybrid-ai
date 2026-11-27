import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  text: string
  tone?: 'ok' | 'warn' | 'info'
  action?: { label: string; run: () => void }
}

let toasts: Toast[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function toast(text: string, opts: Omit<Toast, 'id' | 'text'> = {}) {
  const t: Toast = { id: Date.now() + Math.random(), text, tone: 'ok', ...opts }
  toasts = [...toasts.slice(-3), t]
  emit()
  setTimeout(() => dismiss(t.id), 5500)
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

export function useToasts() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => toasts,
  )
}