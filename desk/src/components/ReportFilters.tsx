import { SlidersHorizontal } from 'lucide-react'
import type { Report, ReportStatus } from '../lib/types'
import { areaOf, reportCode, typeLabel } from '../lib/format'

export interface Filters {
  status: ReportStatus | 'all' | 'open'
  minUrgency: number
  type: string
  area: string
}

export const defaultFilters: Filters = { status: 'open', minUrgency: 1, type: 'all', area: 'all' }

function matchesExceptStatus(r: Report, f: Filters, q: string) {
  const s = q.trim().toLowerCase()
  return (
    r.urgency >= f.minUrgency &&
    (f.type === 'all' || r.type === f.type) &&
    (f.area === 'all' || areaOf(r.placeText) === f.area) &&
    (!s || `${r.placeText} ${r.needs.join(' ')} ${reportCode(r.id)} ${r.type}`.toLowerCase().includes(s))
  )
}
const statusOk = (r: Report, st: Filters['status']) =>
  st === 'all' || (st === 'open' ? r.status !== 'resolved' : r.status === st)

export function applyFilters(list: Report[], f: Filters, q = ''): Report[] {
  return list.filter((r) => statusOk(r, f.status) && matchesExceptStatus(r, f, q))
}

const STATUS_TABS: { v: Filters['status']; label: string }[] = [
  { v: 'open', label: 'Open' }, { v: 'new', label: 'New' }, { v: 'assigned', label: 'Assigned' },
  { v: 'resolved', label: 'Done' }, { v: 'all', label: 'All' },
]
const URGENCY = [1, 3, 4, 5]

export function ReportFilters({ value, onChange, reports, q = '', compact = false, hideStatus = false }: {
  value: Filters; onChange: (f: Filters) => void; reports: Report[]; q?: string; compact?: boolean; hideStatus?: boolean
}) {
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => onChange({ ...value, [k]: v })
  const base = reports.filter((r) => matchesExceptStatus(r, value, q))
  const count = (st: Filters['status']) => base.filter((r) => statusOk(r, st)).length
  const types = [...new Set(reports.map((r) => r.type))].sort()
  const areas = [...new Set(reports.map((r) => areaOf(r.placeText)))].sort()
  const dirty = value.minUrgency !== 1 || value.type !== 'all' || value.area !== 'all'

  return (
    <div className={`flex w-full flex-wrap items-stretch gap-2 ${compact ? 'flex-col' : ''}`}>
      {!hideStatus && (
        <div className={`seg ${compact ? '' : 'min-w-[340px] flex-[5]'}`}>
          {STATUS_TABS.filter((t) => !compact || ['open', 'new', 'all'].includes(t.v)).map((t) => (
            <button key={t.v} data-on={value.status === t.v} onClick={() => set('status', t.v)}>
              {t.label}<span className="font-mono text-[10px] text-faint">{count(t.v)}</span>
            </button>
          ))}
        </div>
      )}

      <div className={`seg ${compact ? '' : 'min-w-[300px] flex-[4]'}`} title="Show by urgency level">
        {URGENCY.map((u) => (
          <button key={u} data-on={value.minUrgency === u} onClick={() => set('minUrgency', u)}>
            {u === 1 ? 'Any' : u === 5 ? 'Only 5' : `${u} and up`}
          </button>
        ))}
      </div>

      {!compact && (
        <>
          <select className="input select-sm min-w-[130px] flex-[1.5] !w-auto" value={value.type} onChange={(e) => set('type', e.target.value)}>
            <option value="all">All types</option>
            {types.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
          </select>
          <select className="input select-sm min-w-[130px] flex-[1.5] !w-auto" value={value.area} onChange={(e) => set('area', e.target.value)}>
            <option value="all">All areas</option>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
          {dirty && (
            <button className="btn !rounded-lg !py-2 text-xs text-muted" onClick={() => onChange({ ...value, minUrgency: 1, type: 'all', area: 'all' })}>
              <SlidersHorizontal size={13} /> Reset
            </button>
          )}
        </>
      )}
    </div>
  )
}