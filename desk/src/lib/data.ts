import { useEffect, useState } from 'react'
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

function parseReport(id: string, x: Record<string, unknown>): Report {
  const lat = toNum(x.lat)
  const lng = toNum(x.lng)
  const status = String(x.status ?? 'new').toLowerCase()
  const needs = Array.isArray(x.needs)
    ? x.needs.map(String)
    : typeof x.needs === 'string' && x.needs ? x.needs.split(',').map((s) => s.trim()) : []
  return {
    id,
    type: String(x.type ?? 'other').toLowerCase(),
    urgency: Math.min(5, Math.max(1, Number(x.urgency) || 1)) as Report['urgency'],
    people: Number(x.people) || 0,
    needs,
    placeText: String(x.placeText ?? 'Unknown place'),
    lat: lat !== undefined && !isNaN(lat) ? lat : undefined,
    lng: lng !== undefined && !isNaN(lng) ? lng : undefined,
    status: (['new', 'assigned', 'resolved'].includes(status) ? status : 'new') as ReportStatus,
    createdAt: toDate(x.createdAt),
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
  const [state, setState] = useState<{ reports: Report[]; loading: boolean; error?: string }>({
    reports: [], loading: isFirebaseEnabled,
  })

  useEffect(() => {
    if (!isFirebaseEnabled || !db) { scheduleDemoIncoming(); return }
    // No orderBy: sorting client-side so mixed createdAt types never hide documents.
    return onSnapshot(
      collection(db, 'reports'),
      (snap) => setState({ loading: false, reports: snap.docs.map((d) => parseReport(d.id, d.data())).sort(newestFirst) }),
      (err) => setState({ reports: [], loading: false, error: err.message }),
    )
  }, [])

  return isFirebaseEnabled ? state : { reports: demoReports, loading: false }
}

export async function updateReportStatus(id: string, status: ReportStatus) {
  if (isFirebaseEnabled && db) {
    await updateDoc(doc(db, 'reports', id), { status })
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