import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { DeskLayout } from './components/DeskLayout'
import SignIn from './pages/SignIn'
import ReportsPage from './pages/ReportsPage'
import MapPage from './pages/MapPage'
import AlertsPage from './pages/AlertsPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/signin" element={<SignIn />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/desk" element={<DeskLayout />}>
              <Route index element={<Navigate to="reports" replace />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="map" element={<MapPage />} />
              <Route path="alerts" element={<AlertsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/desk" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}