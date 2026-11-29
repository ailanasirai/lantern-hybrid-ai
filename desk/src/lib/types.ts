// Field names match the shared Firestore schema used by the Android app.

export type ReportStatus = 'new' | 'assigned' | 'resolved'
export type AlertLevel = 'URGENT' | 'WARNING' | 'INFO'
export const ALERT_LEVELS: AlertLevel[] = ['URGENT', 'WARNING', 'INFO']

/** reports/{id}: type, urgency, people, needs, placeText, lat, lng, status, createdAt */
export interface Report {
  id: string
  type: string            // e.g. flood, earthquake, landslide (free text from the app)
  urgency: 1 | 2 | 3 | 4 | 5
  people: number
  needs: string[]
  placeText: string
  lat?: number
  lng?: number
  status: ReportStatus
  createdAt: Date
}

/** alerts/{id}: level, title, message, region, createdAt */
export interface Alert {
  id: string
  level: AlertLevel
  title: string
  message: string
  region: string          // e.g. "Karachi • Malir"
  createdAt: Date
}

export interface Responder {
  uid: string
  name: string
  email: string
  region: string
  photoURL?: string
}