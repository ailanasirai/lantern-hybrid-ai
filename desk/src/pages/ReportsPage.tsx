import { useEffect, useMemo, useState, type DragEvent } from 'react'
import type React from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Columns3, List } from 'lucide-react'
import { rankReports, useReports, useTick } from '../lib/data'
import type { ReportStatus } from '../lib/types'
import { setStatus, copySummary } from '../lib/actions'
import { useHotkeys } from '../hooks/useHotkeys'
import { ReportCard } from '../components/ReportCard'
import { ReportDetail } from '../components/ReportDetail'
import { MapView } from '../components/MapView'
import { tint } from '../lib/format'
import { applyFilters, defaultFilters, ReportFilters, type Filters } from '../components/ReportFilters'

type View = 'list' | 'board'
const loadView = (): View => { try { return (localStorage.getItem('desk-view') as View) || 'list' } catch { return 'list' } }

export default function ReportsPage() {
  useTick()
  const { reports, loading, error } = useReports()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const q = params.get('q') ?? ''
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [view, setViewState] = useState<View>(loadView)
  const [selectedId, setSelectedId] = useState<string | null>(params.get('focus'))

  const setView = (v: View) => { setViewState(v); try { localStorage.setItem('desk-view', v) } catch { /* ignore */ } }

  useEffect(() => { const f = params.get('focus'); if (f) { setSelectedId(f); setFilters((x) => ({ ...x, status: 'all' })) } }, [params])

  const list = useMemo(() => rankReports(applyFilters(reports, filters, q)), [reports, filters, q])
  useEffect(() => { if (view === 'list' && !selectedId && list.length) setSelectedId(list[0].id) }, [list, view, selectedId])

  const selected = reports.find((r) => r.id === selectedId) ?? null
  const idx = list.findIndex((r) => r.id === selectedId)
  const move = (d: number) => {
    if (!list.length) return
    const n = idx < 0 ? 0 : Math.min(list.length - 1, Math.max(0, idx + d))
    setSelectedId(list[n].id)
    document.getElementById(`q-${list[n].id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  useHotkeys({
    j: () => move(1), k: () => move(-1), ArrowDown: () => move(1), ArrowUp: () => move(-1),
    a: () => { if (selected?.status === 'new') void setStatus(selected, 'assigned') },
    r: () => { if (selected && selected.status !== 'resolved') { void setStatus(selected, 'resolved') } },
    u: () => { if (selected?.status === 'resolved') void setStatus(selected, 'new') },
    c: () => { if (selected) void copySummary(selected) },
    m: () => { if (selected?.lat != null) navigate(`/desk/map?focus=${selected.id}`) },
    b: () => setView(view === 'list' ? 'board' : 'list'),
    Escape: () => setSelectedId(null),
  }, [list, selected, idx, view])

  const open = reports.filter((r) => r.status !== 'resolved')
  const kpis: { label: string; value: number; c: string; hint: string; filter: Pick<Filters, 'status' | 'minUrgency'> }[] = [
    { label: 'Not taken', value: reports.filter((r) => r.status === 'new').length, c: 'var(--color-amber)', hint: 'nobody has taken these yet', filter: { status: 'new', minUrgency: 1 } },
    { label: 'Very urgent', value: open.filter((r) => r.urgency >= 4).length, c: 'var(--color-rose)', hint: 'urgency 4 or 5', filter: { status: 'open', minUrgency: 4 } },
    { label: 'Being handled', value: reports.filter((r) => r.status === 'assigned').length, c: 'var(--color-sky)', hint: 'someone is working on these', filter: { status: 'assigned', minUrgency: 1 } },
    { label: 'People', value: open.reduce((s, r) => s + r.people, 0), c: 'var(--color-mint)', hint: 'still need help', filter: { status: 'open', minUrgency: 1 } },
  ]
  const isActive = (f: Pick<Filters, 'status' | 'minUrgency'>) =>
    filters.status === f.status && filters.minUrgency === f.minUrgency && !(f.status === 'open' && f.minUrgency === 1 && filters === defaultFilters)
  const applyKpi = (f: Pick<Filters, 'status' | 'minUrgency'>) => {
    setFilters(isActive(f) ? defaultFilters : { ...filters, ...f })
    setSelectedId(null)
    if (view === 'board' && f.status !== 'open') setView('list')
  }

  return (
    <div className="space-y-5">
      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(({ label, value, c, hint, filter }) => {
          const on = isActive(filter)
          return (
            <button key={label} type="button" onClick={() => applyKpi(filter)} aria-pressed={on}
              title={on ? 'Click to show all again' : `Click to show only these`}
              data-sel={on ? 'true' : undefined}
              className="glass hover-card group relative overflow-hidden p-4 text-left"
              style={{ '--bc': tint(c, 40), '--bc-hover': c } as React.CSSProperties}>
              <div className="flex items-center justify-between">
                <p className={`text-xs font-semibold uppercase tracking-wider ${on ? 'text-fg' : 'text-muted'}`}>{label}</p>
                <span className={`text-[10px] font-semibold uppercase tracking-wider transition-opacity ${on ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} style={{ color: c }}>
                  {on ? 'Show all' : 'Show these'}
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold" style={{ color: c }}>{value}</p>
              <p className={`text-[11px] ${on ? 'text-fg/75' : 'text-faint'}`}>{hint}</p>
            </button>
          )
        })}
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-stretch gap-2">
        <div className="min-w-0 flex-1"><ReportFilters value={filters} onChange={setFilters} reports={reports} q={q} hideStatus={view === 'board'} /></div>
        <div className="seg w-full sm:w-[220px]">
          <button data-on={view === 'list'} onClick={() => setView('list')}><List size={14} /> List</button>
          <button data-on={view === 'board'} onClick={() => setView('board')}><Columns3 size={14} /> Board <span className="kbd !h-4 !min-w-4 !text-[9px]">B</span></button>
        </div>
      </div>

      {error && <div className="rounded-2xl border border-rose/40 bg-rose/10 p-4 text-sm text-rose">Firestore: {error}</div>}

      {loading ? (
        <div className="grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="glass h-24 animate-pulse" />)}</div>
      ) : view === 'list' ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(340px,440px)_1fr]">
          {/* queue */}
          <section className="glass flex flex-col p-3 lg:sticky lg:top-[150px] lg:max-h-[calc(100vh-170px)]">
            <div className="flex items-center justify-between px-2 pb-3 pt-1">
              <p className="font-display font-bold">Reports <span className="ml-1 font-mono text-xs text-faint">{list.length}</span></p>
              <p className="flex items-center gap-1 text-[11px] text-faint">most urgent first · <span className="kbd">J</span><span className="kbd">K</span></p>
            </div>
            <div className="-mr-1 flex-1 space-y-2 overflow-y-auto pr-1">
              {list.length === 0 ? <Empty /> : list.map((r) => (
                <ReportCard key={r.id} report={r} selected={r.id === selectedId} onSelect={setSelectedId} />
              ))}
            </div>
          </section>

          {/* map + detail */}
          <div className="space-y-5">
            <MapView reports={list} selectedId={selectedId} onSelect={setSelectedId} className="h-[300px]" />
            {selected ? <ReportDetail r={selected} /> : (
              <div className="glass grid h-40 place-items-center text-sm text-muted">Click a report, or press <span className="kbd mx-1">J</span></div>
            )}
          </div>
        </div>
      ) : (
        <Board list={list} selectedId={selectedId} onSelect={setSelectedId} />
      )}

      {/* drawer for board view */}
      {view === 'board' && selected && (
        <div className="fixed inset-0 z-[1050] bg-black/50" onClick={() => setSelectedId(null)}>
          <div className="slide-in absolute inset-y-3 right-3 w-[min(420px,calc(100vw-1.5rem))] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <ReportDetail r={selected} onClose={() => setSelectedId(null)} />
          </div>
        </div>
      )}
    </div>
  )
}

const COLUMNS: { status: ReportStatus; label: string; c: string }[] = [
  { status: 'new', label: 'New', c: 'var(--color-amber)' },
  { status: 'assigned', label: 'Assigned', c: 'var(--color-sky)' },
  { status: 'resolved', label: 'Done', c: 'var(--color-mint)' },
]

function Board({ list, selectedId, onSelect }: { list: ReturnType<typeof rankReports>; selectedId: string | null; onSelect: (id: string) => void }) {
  const [over, setOver] = useState<ReportStatus | null>(null)
  const drop = (e: DragEvent, status: ReportStatus) => {
    e.preventDefault(); setOver(null)
    const r = list.find((x) => x.id === e.dataTransfer.getData('text/plain'))
    if (r) void setStatus(r, status)
  }
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {COLUMNS.map(({ status, label, c }) => {
        const items = list.filter((r) => r.status === status)
        return (
          <section key={status}
            onDragOver={(e) => { e.preventDefault(); setOver(status) }} onDragLeave={() => setOver(null)} onDrop={(e) => drop(e, status)}
            className={`glass flex min-h-[420px] flex-col p-3 transition-colors ${over === status ? '!border-amber/60 !bg-amber/[0.05]' : ''}`}>
            <div className="flex items-center justify-between px-2 pb-3 pt-1">
              <p className="flex items-center gap-2 font-display font-bold"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: c }} /> {label}</p>
              <span className="font-display text-lg font-extrabold" style={{ color: c }}>{items.length}</span>
            </div>
            <div className="flex-1 space-y-2">
              {items.map((r) => <ReportCard key={r.id} report={r} selected={r.id === selectedId} onSelect={onSelect} draggable />)}
              {items.length === 0 && <p className="rounded-2xl border border-dashed border-ink/10 p-6 text-center text-xs text-faint">Drag a report here</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Empty() {
  return (
    <div className="grid place-items-center gap-2 py-14 text-center">
      <p className="font-semibold">Nothing to show</p>
      <p className="text-xs text-muted">Try changing the filters above.</p>
    </div>
  )
}