import type { AlertLevel, ReportStatus } from './types'

export function timeAgo(d: Date): string {
  const s = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000))
  if (s < 45) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} min ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export const clock = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })

export const typeLabel = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : 'Other')

/** "Karachi • Malir, near bridge" -> "Karachi" (used for the area filter) */
export const areaOf = (placeText: string) => (placeText.split('•')[0] ?? '').trim() || 'Unknown'

export const reportCode = (id: string) => `R-${id.replace(/^r-?/i, '').slice(-4).toUpperCase()}`

export const statusLabel: Record<ReportStatus, string> = {
  new: 'New', assigned: 'Assigned', resolved: 'Done',
}

export const levelLabel: Record<AlertLevel, string> = {
  URGENT: 'Urgent', WARNING: 'Warning', INFO: 'Info',
}

// Marker / pill colours by urgency (1 calm -> 5 red)
export const urgencyColor: Record<number, string> = {
  5: '#f43f5e', 4: '#fb7185', 3: '#f59e0b', 2: '#38bdf8', 1: '#2dd4bf',
}