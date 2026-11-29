import { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, doc, onSnapshot, serverTimestamp, Timestamp, updateDoc } from 'firebase/firestore'
import { db, isFirebaseEnabled } from './firebase'
import { incomingDemoReport, mockAlerts, mockReports } from './mockData'
import { ALERT_LEVELS, type Alert, type AlertLevel, type Report, type ReportStatus } from './types'

/**
 * How Desk writes alerts.createdAt.
 *  'timestamp' -> Firestore Timestamp (recommended)
 *  'hhmm'      -> plain string like "11:05" (only if the Android app stores it that way)
 * Check one alert doc Mahbub made in the Firestore console and match it.
 */
const CREATED_AT_FORMAT: 'timestamp' | 'hhmm' = 'timestamp'

/* ---------------- demo (in-memory) store ---------------- */
type Listener = () => void
const demo = {
  reports: [...mockReports],
  alerts: [...mockAlerts],
  listeners: new Set<Listener>(),
  emit() { this.listeners.forEach((l) => l()) },
}
let demoIncomingScheduled = false
function scheduleDemoIncoming() {
  if (demoIncomingScheduled) return
  demoIncomingScheduled = true
  setTimeout(() => {
    demo.reports = [{ ...incomingDemoReport, createdAt: new Date() }, ...demo.reports]
    demo.emit()
  }, 20_000)
}
function useDemo<T>(pick: () => T): T {
  const [value, setValue] = useState(pick)
  useEffect(() => {
    const l = () => setValue(pick())
    demo.listeners.add(l)
    return () => { demo.listeners.delete(l) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return value
}

/* ---------------- parsing helpers (tolerant of how the app stores data) ---------------- */
export function toDate(v: unknown): Date {
  if (v instanceof Timestamp) return v.toDate()
  if (v instanceof Date) return v
  if (typeof v === 'number') return new Date(v < 1e12 ? v * 1000 : v)
  if (typeof v === 'string') {
    const hhmm = v.match(/^(\d{1,2}):(\d{2})$/)
    if (hhmm) {
      const d = new Date()
      d.setHours(Number(hhmm[1]), Number(hhmm[2]), 0, 0)
      return d
    }
    const parsed = new Date(v)
    if (!isNaN(parsed.getTime())) return parsed
  }
  if (v && typeof v === 'object' && 'seconds' in v) return new Date((v as { seconds: number }).seconds * 1000)
  return new Date(0)
}

const toNum = (v: unknown) => (v === null || v === undefined || v === '' ? undefined : Number(v))
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const okNum = (n: number | undefined) => (n !== undefined && !isNaN(n) ? n : undefined)

/** Reads a position from the phone app's `location` field or top-level lat/lng.
 *  Accepts a Firestore GeoPoint, {lat,lng}, {latitude,longitude} or a "lat,lng" string. */
function readLatLng(x: Record<string, unknown>): { lat?: number; lng?: number } {
  const loc = x.location as Record<string, unknown> | string | null | undefined
  if (loc && typeof loc === 'object') {
    const lat = okNum(toNum(loc.latitude ?? loc.lat))
    const lng = okNum(toNum(loc.longitude ?? loc.lng ?? loc.lon))
    if (lat !== undefined && lng !== undefined) return { lat, lng }
  }
  if (typeof loc === 'string') {
    const m = loc.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (m) return { lat: Number(m[1]), lng: Number(m[2]) }
  }
  const lat = okNum(toNum(x.lat ?? x.latitude))
  const lng = okNum(toNum(x.lng ?? x.longitude))
  return lat !== undefined && lng !== undefined ? { lat, lng } : {}
}

const URGENCY_WORDS: Record<string, number> = { CRITICAL: 5, HIGH: 4, MEDIUM: 3, MODERATE: 3, LOW: 2, MINIMAL: 1 }
function readUrgency(x: Record<string, unknown>): Report['urgency'] {
  const raw = x.urgency ?? x.severity ?? x.priority
  const n = typeof raw === 'string' && isNaN(Number(raw)) ? URGENCY_WORDS[raw.toUpperCase()] : Number(raw)
  return Math.min(5, Math.max(1, Math.round(n || 1))) as Report['urgency']
}

function readStatus(raw: string): ReportStatus {
  const s = raw.toLowerCase()
  if (['assigned', 'in_progress', 'in-progress', 'inprogress', 'accepted'].includes(s)) return 'assigned'
  if (['resolved', 'done', 'closed', 'completed'].includes(s)) return 'resolved'
  return 'new'
}

/* ---------- place names for reports that only have GPS (free OpenStreetMap lookup, cached) ---------- */
const PLACE_KEY = 'lantern-desk-places'
const placeCache = new Map<string, string>(Object.entries((() => {
  try { return JSON.parse(localStorage.getItem(PLACE_KEY) || '{}') as Record<string, string> } catch { return {} }
})()))
const placePending = new Set<string>()
const placeListeners = new Set<() => void>()
let placeQueue: Promise<void> = Promise.resolve()
const placeKey = (lat: number, lng: number) => `${lat.toFixed(3)},${lng.toFixed(3)}`

function lookupPlace(lat: number, lng: number) {
  const key = placeKey(lat, lng)
  if (placeCache.has(key) || placePending.has(key)) return
  placePending.add(key)
  // one request per second, as the free service asks
  placeQueue = placeQueue.then(async () => {
    let name = ''
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=en&lat=${lat}&lon=${lng}`)
      const a = ((await r.json()) as { address?: Record<string, string> }).address ?? {}
      const local = a.suburb || a.neighbourhood || a.village || a.town || a.city_district || a.hamlet
      const wider = a.city || a.town || a.county || a.state
      name = [...new Set([local, wider].filter(Boolean))].join(', ')
    } catch { /* offline: keep showing the coordinates */ }
    placePending.delete(key)
    if (name) {
      placeCache.set(key, `Near ${name}`)
      try { localStorage.setItem(PLACE_KEY, JSON.stringify(Object.fromEntries(placeCache))) } catch { /* ignore */ }
      placeListeners.forEach((l) => l())
    }
    await new Promise((res) => setTimeout(res, 1100))
  })
}

function placeFromGps(lat: number, lng: number): string {
  const known = placeCache.get(placeKey(lat, lng))
  if (known) return known
  if (isFirebaseEnabled) lookupPlace(lat, lng)
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`
}

/** Remembers how each report stores its status (NEW vs new) so Desk writes back in the same style. */
const statusStyle = new Map<string, { upper: boolean; msUpdatedAt: boolean }>()

function parseReport(id: string, x: Record<string, unknown>): Report {
  const rawStatus = String(x.status ?? 'new')
  statusStyle.set(id, { upper: rawStatus === rawStatus.toUpperCase(), msUpdatedAt: typeof x.updatedAt === 'number' })
  const needs = Array.isArray(x.needs)
    ? x.needs.map(String).filter(Boolean)
    : typeof x.needs === 'string' && x.needs ? x.needs.split(',').map((s) => s.trim()).filter(Boolean) : []
  const loc = x.location as Record<string, unknown> | null | undefined
  const { lat, lng } = readLatLng(x)
  return {
    id,
    type: String(x.type ?? 'other').toLowerCase(),
    urgency: readUrgency(x),
    people: Number(x.people ?? x.peopleCount) || 0,
    needs,
    placeText:
      text(x.placeText) ?? text(x.placeDescription) ?? text(loc && typeof loc === 'object' ? loc.name ?? loc.address : undefined)
      ?? (lat !== undefined && lng !== undefined ? placeFromGps(lat, lng) : 'No place given'),
    lat,
    lng,
    status: readStatus(rawStatus),
    createdAt: toDate(x.createdAt ?? x.sentAt),
  }
}

function parseAlert(id: string, x: Record<string, unknown>): Alert {
  const lvl = String(x.level ?? 'INFO').toUpperCase() as AlertLevel
  return {
    id,
    level: ALERT_LEVELS.includes(lvl) ? lvl : 'INFO',
    title: String(x.title ?? ''),
    message: String(x.message ?? ''),
    region: String(x.region ?? ''),
    createdAt: toDate(x.createdAt),
  }
}

const newestFirst = <T extends { createdAt: Date }>(a: T, b: T) => b.createdAt.getTime() - a.createdAt.getTime()

/* ---------------- reports ---------------- */
export function useReports(): { reports: Report[]; loading: boolean; error?: string } {
  const demoReports = useDemo(() => demo.reports)
  const [state, setState] = useState<{ docs: { id: string; data: Record<string, unknown> }[]; loading: boolean; error?: string }>({
    docs: [], loading: isFirebaseEnabled,
  })
  const [placeVersion, setPlaceVersion] = useState(0)

  useEffect(() => {
    if (!isFirebaseEnabled || !db) { scheduleDemoIncoming(); return }
    const onPlace = () => setPlaceVersion((v) => v + 1)
    placeListeners.add(onPlace)
    // No orderBy: sorting client-side so mixed createdAt types never hide documents.
    const stop = onSnapshot(
      collection(db, 'reports'),
      (snap) => setState({ loading: false, docs: snap.docs.map((d) => ({ id: d.id, data: d.data() })) }),
      (err) => setState({ docs: [], loading: false, error: err.message }),
    )
    return () => { placeListeners.delete(onPlace); stop() }
  }, [])

  const reports = useMemo(
    () => state.docs.map((d) => parseReport(d.id, d.data)).sort(newestFirst),
    [state.docs, placeVersion], // eslint-disable-line react-hooks/exhaustive-deps
  )

  return isFirebaseEnabled ? { reports, loading: state.loading, error: state.error } : { reports: demoReports, loading: false }
}

export async function updateReportStatus(id: string, status: ReportStatus) {
  if (isFirebaseEnabled && db) {
    // Match the phone app's style: "NEW"/"ASSIGNED"/"RESOLVED" if it uses capitals, and a ms updatedAt if it has one.
    const style = statusStyle.get(id)
    const patch: Record<string, unknown> = { status: style?.upper ? status.toUpperCase() : status }
    if (style?.msUpdatedAt) patch.updatedAt = Date.now()
    await updateDoc(doc(db, 'reports', id), patch)
    return
  }
  demo.reports = demo.reports.map((r) => (r.id === id ? { ...r, status } : r))
  demo.emit()
}

/** Highest urgency first, then newest. Resolved sink to the bottom. */
export function rankReports(list: Report[]): Report[] {
  return [...list].sort((a, b) => {
    const ra = a.status === 'resolved' ? 1 : 0
    const rb = b.status === 'resolved' ? 1 : 0
    if (ra !== rb) return ra - rb
    if (b.urgency !== a.urgency) return b.urgency - a.urgency
    return newestFirst(a, b)
  })
}

/* ---------------- alerts ---------------- */
export function useAlerts(): { alerts: Alert[]; loading: boolean; error?: string } {
  const demoAlerts = useDemo(() => demo.alerts)
  const [state, setState] = useState<{ alerts: Alert[]; loading: boolean; error?: string }>({
    alerts: [], loading: isFirebaseEnabled,
  })

  useEffect(() => {
    if (!isFirebaseEnabled || !db) return
    return onSnapshot(
      collection(db, 'alerts'),
      (snap) => setState({ loading: false, alerts: snap.docs.map((d) => parseAlert(d.id, d.data())).sort(newestFirst) }),
      (err) => setState({ alerts: [], loading: false, error: err.message }),
    )
  }, [])

  return isFirebaseEnabled ? state : { alerts: demoAlerts, loading: false }
}

export interface NewAlert {
  level: AlertLevel
  title: string
  message: string
  region: string
}

/** Writes exactly: level, title, message, region, createdAt */
export async function sendAlert(a: NewAlert) {
  const payload = { level: a.level, title: a.title, message: a.message, region: a.region }
  if (isFirebaseEnabled && db) {
    const now = new Date()
    const createdAt = CREATED_AT_FORMAT === 'hhmm'
      ? `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      : serverTimestamp()
    await addDoc(collection(db, 'alerts'), { ...payload, createdAt })
    return
  }
  await new Promise((r) => setTimeout(r, 500))
  demo.alerts = [{ ...payload, id: `a${Date.now()}`, createdAt: new Date() }, ...demo.alerts]
  demo.emit()
}

/** Region names seen in alerts + areas seen in reports, for dropdowns/suggestions. */
export function useRegionOptions(): string[] {
  const { alerts } = useAlerts()
  const { reports } = useReports()
  const set = new Set<string>()
  alerts.forEach((a) => a.region && set.add(a.region))
  reports.forEach((r) => set.add(r.placeText.split('•')[0].trim()))
  return [...set].filter(Boolean).sort()
}

/** Re-render every 30s so "x min ago" labels stay fresh. */
export function useTick(ms = 30_000) {
  const [, set] = useState(0)
  useEffect(() => {
    const t = setInterval(() => set((n) => n + 1), ms)
    return () => clearInterval(t)
  }, [ms])
}