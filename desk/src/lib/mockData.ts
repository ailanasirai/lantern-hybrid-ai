import type { Alert, Report } from './types'

const minsAgo = (m: number) => new Date(Date.now() - m * 60_000)

// Demo data in the same shape as Firestore (used only when .env.local has no keys)
export const mockReports: Report[] = [
  { id: 'r408', type: 'flood', urgency: 5, people: 9, needs: ['rescue boat', 'medical'],
    placeText: 'Karachi • Malir, near Malir River bridge', lat: 24.8936, lng: 67.1990, status: 'new', createdAt: minsAgo(2) },
  { id: 'r407', type: 'earthquake', urgency: 4, people: 20, needs: ['structural check', 'shelter'],
    placeText: 'Swat Valley • Mingora clinic', lat: 34.7717, lng: 72.3602, status: 'new', createdAt: minsAgo(6) },
  { id: 'r406', type: 'landslide', urgency: 3, people: 14, needs: ['road clearing'],
    placeText: 'Dir • Hill Road', lat: 35.2058, lng: 71.8757, status: 'assigned', createdAt: minsAgo(14) },
  { id: 'r405', type: 'flood', urgency: 2, people: 35, needs: ['food', 'drinking water'],
    placeText: 'Karachi • Gulshan, Government School', lat: 24.9204, lng: 67.0932, status: 'new', createdAt: minsAgo(22) },
  { id: 'r404', type: 'flood', urgency: 1, people: 0, needs: [],
    placeText: 'Karachi • Sector 4', status: 'resolved', createdAt: minsAgo(31) },
]

// Arrives 20s after load in demo mode: "signal returns, a red marker appears".
export const incomingDemoReport: Report = {
  id: 'r409', type: 'flood', urgency: 5, people: 6, needs: ['rescue boat', 'drinking water'],
  placeText: 'Karachi • Malir, Model Colony', lat: 24.8790, lng: 67.1840, status: 'new', createdAt: new Date(),
}

export const mockAlerts: Alert[] = [
  { id: 'a1', level: 'URGENT', title: 'Sudden flood', message: 'Leave low streets now. Go to the nearest safe place.', region: 'Karachi • Malir', createdAt: minsAgo(3) },
  { id: 'a2', level: 'WARNING', title: 'More shaking may come', message: 'Small shakes may come again. Stay away from walls with cracks.', region: 'Swat Valley', createdAt: minsAgo(18) },
  { id: 'a3', level: 'WARNING', title: 'Landslide danger on hill road', message: 'Do not use the hill road until the team checks it.', region: 'Dir • Hill Road', createdAt: minsAgo(48) },
  { id: 'a4', level: 'INFO', title: 'Help camp is open at Government School', message: 'You can get clean water, food and a safe place to stay.', region: 'Karachi • Gulshan', createdAt: minsAgo(58) },
  { id: 'a5', level: 'INFO', title: 'Sector 4 is safe now', message: 'The water has gone down. You can go back home carefully.', region: 'Karachi • Sector 4', createdAt: minsAgo(88) },
]