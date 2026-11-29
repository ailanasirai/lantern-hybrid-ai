import { Link } from 'react-router-dom'
import { CheckCheck, Clipboard, ExternalLink, Map as MapIcon, RotateCcw, UserPlus, X } from 'lucide-react'
import type { Report } from '../lib/types'
import { clock, reportCode, timeAgo, typeLabel } from '../lib/format'
import { copySummary, setStatus } from '../lib/actions'
import { StatusBadge, UrgencyDots, UrgencyOrb } from './Badges'

export function ReportDetail({ r, onClose, showMapLink = true }: { r: Report; onClose?: () => void; showMapLink?: boolean }) {
  const hasLoc = r.lat != null && r.lng != null
  return (
    <section className="glass fade-in space-y-5 p-5">
      <div className="flex items-start gap-4">
        <UrgencyOrb urgency={r.urgency} size={56} dim={r.status === 'resolved'} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {typeLabel(r.type)} <span className="font-mono normal-case tracking-normal text-faint">{reportCode(r.id)}</span>
          </p>
          <h3 className="mt-1 text-xl font-extrabold leading-tight">{r.placeText}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge status={r.status} /><UrgencyDots urgency={r.urgency} /></div>
        </div>
        {onClose && (
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors hover:bg-white/10 hover:text-fg" title="Close (Esc)">
            <X size={16} />
          </button>
        )}
      </div>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white/[0.04] p-3">
          <dt className="text-[10px] uppercase tracking-wider text-muted">People</dt>
          <dd className="mt-1 font-display text-xl font-extrabold">{r.people}</dd>
        </div>
        <div className="rounded-2xl bg-white/[0.04] p-3">
          <dt className="text-[10px] uppercase tracking-wider text-muted">Came in at</dt>
          <dd className="mt-1 font-display text-xl font-extrabold">{clock(r.createdAt)}</dd>
        </div>
        <div className="rounded-2xl bg-white/[0.04] p-3">
          <dt className="text-[10px] uppercase tracking-wider text-muted">Waiting</dt>
          <dd className="mt-1 font-display text-xl font-extrabold">{timeAgo(r.createdAt).replace(' ago', '')}</dd>
        </div>
      </dl>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">What they need</p>
        {r.needs.length ? (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            {r.needs.map((n) => (
              <li key={n} className="flex items-center gap-2 capitalize">
                <span className="h-1.5 w-1.5 shrink-0 rounded-[2px] bg-amber" />{n}
              </li>
            ))}
          </ul>
        ) : <span className="text-sm text-muted">Nothing listed</span>}
      </div>

      <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 text-sm">
        {hasLoc ? (
          <>
            <span className="font-mono text-xs text-muted">{r.lat!.toFixed(4)}, {r.lng!.toFixed(4)}</span>
            <div className="flex gap-3">
              {showMapLink && <Link to={`/desk/map?focus=${r.id}`} className="link inline-flex items-center gap-1 font-semibold text-sky"><MapIcon size={14} /> Map</Link>}
              <a href={`https://maps.google.com/?q=${r.lat},${r.lng}`} target="_blank" rel="noreferrer"
                className="link inline-flex items-center gap-1 font-semibold text-sky"><ExternalLink size={14} /> Directions</a>
            </div>
          </>
        ) : <span className="text-muted">No map location. Only the place name was sent.</span>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {r.status === 'new' && (
          <button className="btn !border-sky/30 !bg-sky/15 text-sky hover:!bg-sky/25" onClick={() => setStatus(r, 'assigned')}>
            <UserPlus size={16} /> Assign <span className="kbd">A</span>
          </button>
        )}
        {r.status !== 'resolved' ? (
          <button className={`btn !border-mint/30 !bg-mint/15 text-mint hover:!bg-mint/25 ${r.status !== 'new' ? 'col-span-2' : ''}`} onClick={() => setStatus(r, 'resolved')}>
            <CheckCheck size={16} /> Mark done <span className="kbd">R</span>
          </button>
        ) : (
          <button className="btn col-span-2" onClick={() => setStatus(r, 'new')}>
            <RotateCcw size={16} /> Open again <span className="kbd">U</span>
          </button>
        )}
        <button className="btn col-span-2 text-muted" onClick={() => copySummary(r)}>
          <Clipboard size={15} /> Copy report text <span className="kbd">C</span>
        </button>
      </div>
    </section>
  )
}