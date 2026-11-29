import type { AlertLevel, Report, ReportStatus } from '../lib/types'
import { statusLabel, tint, urgencyColor } from '../lib/format'

/** Round badge showing urgency 1-5 */
export function UrgencyOrb({ urgency, size = 40, dim = false }: { urgency: Report['urgency']; size?: number; dim?: boolean }) {
  const c = dim ? 'var(--color-faint)' : urgencyColor[urgency]
  return (
    <div className="relative grid shrink-0 place-items-center rounded-full font-display font-extrabold text-[var(--on-accent)]"
      style={{ width: size, height: size, fontSize: size * 0.4, background: c }}>
      {urgency}
    </div>
  )
}

export function UrgencyDots({ urgency }: { urgency: number }) {
  return (
    <span className="inline-flex gap-[3px]">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className="h-1.5 w-3 rounded-[1px]"
          style={{ background: i <= urgency ? urgencyColor[urgency] : tint('var(--color-ink)', 12) }} />
      ))}
    </span>
  )
}

const statusStyle: Record<ReportStatus, string> = {
  new: 'text-amber',
  assigned: 'text-sky',
  resolved: 'text-mint',
}

export function StatusBadge({ status }: { status: ReportStatus }) {
  return <span className={`tag ${statusStyle[status]}`}>{statusLabel[status]}</span>
}

export const levelColor: Record<AlertLevel, string> = { URGENT: 'var(--color-rose)', WARNING: 'var(--color-amber)', INFO: 'var(--color-sky)' }

export function LevelBadge({ level }: { level: AlertLevel }) {
  const c = levelColor[level]
  return (
    <span className="tag font-mono" style={{ color: c }}>{level}</span>
  )
}