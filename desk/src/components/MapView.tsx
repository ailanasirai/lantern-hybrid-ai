import { useEffect, useState, type ReactNode } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap } from 'react-leaflet'
import { Crosshair } from 'lucide-react'
import type { Report } from '../lib/types'
import { urgencyColor } from '../lib/format'
import { useTheme } from '../lib/theme'

function pinIcon(r: Report, selected: boolean, fresh: boolean) {
  const done = r.status === 'resolved'
  void fresh
  const cls = ['pin', selected && 'sel', done && 'done'].filter(Boolean).join(' ')
  return L.divIcon({
    className: 'pin-wrap',
    html: `<div class="${cls}" style="--c:${urgencyColor[r.urgency]}">${r.urgency}</div>`,
    iconSize: [30, 30], iconAnchor: [15, 15],
  })
}

function Controller({ points, selected, fitKey }: { points: Report[]; selected?: Report; fitKey: number }) {
  const map = useMap()
  useEffect(() => {
    if (!points.length) return
    map.fitBounds(points.map((p) => [p.lat!, p.lng!] as [number, number]), { padding: [60, 60], maxZoom: 11 })
  }, [fitKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (selected?.lat != null) map.flyTo([selected.lat, selected.lng!], Math.max(map.getZoom(), 11), { duration: 0.7 })
  }, [selected?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 200)
    return () => clearTimeout(t)
  }, [map])
  return null
}

interface Props {
  reports: Report[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  fresh?: Set<string>
  className?: string
  children?: ReactNode
  showLegend?: boolean
  zoomPosition?: 'bottomright' | 'bottomleft' | 'topleft' | 'topright'
}

export function MapView({ reports, selectedId, onSelect, fresh, className = '', children, showLegend = true, zoomPosition = 'bottomright' }: Props) {
  const pts = reports.filter((r) => r.lat != null && r.lng != null)
  const selected = pts.find((r) => r.id === selectedId)
  const [fitKey, setFitKey] = useState(0)
  const hasPts = pts.length > 0
  const [theme] = useTheme()
  const tone = theme === 'light' ? 'Light' : 'Dark'
  useEffect(() => { if (hasPts) setFitKey((k) => k + 1) }, [hasPts])

  return (
    <div className={`relative isolate overflow-hidden rounded-[22px] border border-ink/10 ${className}`}>
      <MapContainer center={[30, 69.5]} zoom={5} maxZoom={16} zoomControl={false} className="h-full w-full">
        {/* Esri grey map (dark or light to match the theme): English labels, no API key needed */}
        <TileLayer
          key={`base-${tone}`}
          attribution='Map &copy; <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, &copy; OpenStreetMap contributors'
          url={`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${tone}_Gray_Base/MapServer/tile/{z}/{y}/{x}`}
          maxZoom={16}
        />
        {/* place names on top of the base map */}
        <TileLayer
          key={`ref-${tone}`}
          url={`https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_${tone}_Gray_Reference/MapServer/tile/{z}/{y}/{x}`}
          maxZoom={16}
          zIndex={2}
        />
        <ZoomControl position={zoomPosition} />
        <Controller points={pts} selected={selected} fitKey={fitKey} />
        {pts.map((r) => (
          <Marker key={r.id} position={[r.lat!, r.lng!]}
            icon={pinIcon(r, r.id === selectedId, !!fresh?.has(r.id))}
            zIndexOffset={r.id === selectedId ? 1000 : r.urgency * 10}
            eventHandlers={{ click: () => onSelect?.(r.id) }}>
            <Tooltip direction="top" offset={[0, -20]}>{r.placeText}</Tooltip>
          </Marker>
        ))}
      </MapContainer>

      <button onClick={() => setFitKey((k) => k + 1)} title="Show all reports"
        className="btn absolute right-3 top-3 z-[500] !rounded-lg !bg-panel !px-2.5 !py-2">
        <Crosshair size={15} />
      </button>

      {showLegend && (
        <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex items-center gap-2 rounded-lg border border-ink/10 bg-panel px-3 py-2 text-[11px] text-muted">Urgency
          {[5, 4, 3, 2, 1].map((u) => (
            <span key={u} className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: urgencyColor[u] }} />{u}
            </span>
          ))}
        </div>
      )}
      {children}
    </div>
  )
}