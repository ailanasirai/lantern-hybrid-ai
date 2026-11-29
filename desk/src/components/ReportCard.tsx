import type React from 'react'
import { CheckCheck, UserPlus } from 'lucide-react'
import type { Report } from '../lib/types'
import { reportCode, timeAgo, tint, typeLabel, urgencyColor } from '../lib/format'
import { setStatus } from '../lib/actions'
import { StatusBadge, UrgencyOrb } from './Badges'

interface Props {
  report: Report
  selected?: boolean
  fresh?: boolean
  onSelect?: (id: string) => void
  draggable?: boolean
}

export function ReportCard({ report: r, selected, fresh, onSelect, draggable }: Props) {
  const done = r.status === 'resolved'
  const c = done ? 'var(--color-faint)' : urgencyColor[r.urgency]
  return (
    <article
      id={`q-${r.id}`}
      draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', r.id); e.dataTransfer.effectAllowed = 'move' }}
      onClick={() => onSelect?.(r.id)}
      data-sel={selected ? 'true' : undefined}
      className={`hover-card group relative cursor-pointer overflow-hidden rounded-2xl bg-ink/[0.02] p-3.5
        ${done && !selected ? 'opacity-60' : ''} ${fresh ? 'fade-in' : ''}`}
      style={{ '--bc': tint(c, 33), '--bc-hover': c } as React.CSSProperties}
    >

      <div className="flex items-start gap-3">
        <UrgencyOrb urgency={r.urgency} size={38} dim={done} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate font-display text-[15px] font-bold">{r.placeText}</p>
            <span data-hide={selected && !done ? 'true' : undefined} className={`qa-time shrink-0 text-[11px] ${selected ? 'text-fg/80' : 'text-muted'}`}>{timeAgo(r.createdAt)}</span>
            {!done && (
              <div className="qa -my-1 shrink-0 gap-1.5" data-show={selected ? 'true' : undefined} onClick={(e) => e.stopPropagation()}>
                {r.status === 'new' && (
                  <button title="Assign to a team (A)" aria-label="Assign" onClick={() => setStatus(r, 'assigned')} className="qa-btn qa-assign">
                    <UserPlus size={16} strokeWidth={2.4} />
                  </button>
                )}
                <button title="Mark as done (R)" aria-label="Mark as done" onClick={() => setStatus(r, 'resolved')} className="qa-btn qa-done">
                  <CheckCheck size={16} strokeWidth={2.6} />
                </button>
              </div>
            )}
          </div>
          <p className={`mt-0.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider ${selected ? 'text-fg/80' : 'text-muted'}`}>
            <span>{typeLabel(r.type)}</span>
            <span className="font-mono normal-case tracking-normal text-faint">{reportCode(r.id)}</span>
            {r.lat == null && <span className="normal-case tracking-normal text-faint">no map location</span>}
          </p>
          <div className="mt-2 flex items-center gap-3">
            <p className="min-w-0 flex-1 truncate text-xs text-fg/75">
              <span className="font-semibold text-fg">{r.people} people</span>
              {r.needs.length > 0 && <span className={selected ? 'text-fg/80' : 'text-muted'}> · needs {r.needs.join(', ')}</span>}
            </p>
            <StatusBadge status={r.status} />
          </div>
        </div>
      </div>

    </article>
  )
}