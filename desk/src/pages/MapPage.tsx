import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { rankReports, useReports, useTick } from '../lib/data'
import { timeAgo, typeLabel, urgencyColor } from '../lib/format'
import { setStatus, copySummary } from '../lib/actions'
import { useHotkeys } from '../hooks/useHotkeys'
import { MapView } from '../components/MapView'
import { ReportDetail } from '../components/ReportDetail'
import { applyFilters, defaultFilters, ReportFilters, type Filters } from '../components/ReportFilters'

export default function MapPage() {
  useTick()
  const { reports } = useReports()
  const [params] = useSearchParams()
  const q = params.get('q') ?? ''
  const [filters, setFilters] = useState<Filters>(defaultFilters)
  const [selectedId, setSelectedId] = useState<string | null>(params.get('focus'))
  const [panelOpen, setPanelOpen] = useState(true)

  useEffect(() => { const f = params.get('focus'); if (f) { setSelectedId(f); setFilters((x) => ({ ...x, status: 'all' })) } }, [params])

  const list = useMemo(() => rankReports(applyFilters(reports, filters, q)), [reports, filters, q])
  const selected = reports.find((r) => r.id === selectedId) ?? null
  const unlocated = list.filter((r) => r.lat == null).length

  // highlight newly arrived reports
  const seen = useRef<Set<string> | null>(null)
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!seen.current) { if (reports.length) seen.current = new Set(reports.map((r) => r.id)); return }
    const n = reports.filter((r) => !seen.current!.has(r.id))
    if (!n.length) return
    n.forEach((r) => seen.current!.add(r.id))
    setFresh((s) => new Set([...s, ...n.map((r) => r.id)]))
    const t = setTimeout(() => setFresh(new Set()), 15_000)
    return () => clearTimeout(t)
  }, [reports])

  const located = list.filter((r) => r.lat != null)
  const idx = located.findIndex((r) => r.id === selectedId)
  const move = (d: number) => {
    if (!located.length) return
    const n = idx < 0 ? 0 : Math.min(located.length - 1, Math.max(0, idx + d))
    setSelectedId(located[n].id)
    document.getElementById(`m-${located[n].id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  useHotkeys({
    j: () => move(1), k: () => move(-1), ArrowDown: () => move(1), ArrowUp: () => move(-1),
    a: () => { if (selected?.status === 'new') void setStatus(selected, 'assigned') },
    r: () => { if (selected && selected.status !== 'resolved') void setStatus(selected, 'resolved') },
    u: () => { if (selected?.status === 'resolved') void setStatus(selected, 'new') },
    c: () => { if (selected) void copySummary(selected) },
    Escape: () => setSelectedId(null),
  }, [located, selected, idx])

  return (
    <MapView reports={list} selectedId={selectedId} onSelect={setSelectedId} fresh={fresh}
      className="h-[calc(100vh-210px)] min-h-[520px]" showLegend={false} zoomPosition="bottomleft">
      {/* floating queue */}
      <div className="absolute left-3 top-3 z-[600] flex max-h-[calc(100%-1.5rem)] w-[min(340px,calc(100%-1.5rem))] flex-col rounded-2xl border border-white/10 bg-panel">
        <button onClick={() => setPanelOpen((v) => !v)} className="flex items-center justify-between rounded-t-2xl px-4 py-3 transition-colors hover:bg-white/[0.04]">
          <span className="font-display font-bold">Reports <span className="ml-1 font-mono text-xs text-faint">{located.length} on the map</span></span>
          <ChevronDown size={16} className={`text-muted transition ${panelOpen ? '' : '-rotate-90'}`} />
        </button>
        {panelOpen && (
          <>
            <div className="border-t border-white/5 px-3 py-2.5"><ReportFilters value={filters} onChange={setFilters} reports={reports} q={q} compact /></div>
            <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-2">
              {list.map((r) => (
                <button id={`m-${r.id}`} key={r.id} onClick={() => setSelectedId(r.id)} disabled={r.lat == null}
                  className={`hover-row flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left disabled:cursor-default
                    ${r.id === selectedId ? 'bg-amber/10 ring-1 ring-amber/50' : ''} ${fresh.has(r.id) ? 'ring-1 ring-rose/60' : ''} ${r.status === 'resolved' ? 'opacity-50' : ''}`}>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full font-display text-xs font-extrabold text-bg"
                    style={{ background: urgencyColor[r.urgency] }}>{r.urgency}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.placeText}</span>
                    <span className="flex items-center gap-1 text-[11px] text-muted">
                      {typeLabel(r.type)} · {timeAgo(r.createdAt)}{r.lat == null && ' · not on map'}
                    </span>
                  </span>
                  {fresh.has(r.id) && <span className="text-[10px] font-bold uppercase text-rose">New</span>}
                </button>
              ))}
              {unlocated > 0 && <p className="px-2 pt-1 text-[11px] text-faint">{unlocated} not on the map (no location sent)</p>}
            </div>
          </>
        )}
      </div>

      {/* floating detail */}
      {selected && (
        <div className="absolute bottom-3 right-3 z-[600] max-h-[calc(100%-1.5rem)] w-[min(380px,calc(100%-1.5rem))] overflow-y-auto rounded-[20px]">
          <ReportDetail r={selected} onClose={() => setSelectedId(null)} showMapLink={false} />
        </div>
      )}
    </MapView>
  )
}