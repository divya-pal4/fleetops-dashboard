import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { ConfigMissing } from './components/layout/ConfigMissing'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { AuthProvider } from './lib/auth'
import { isSupabaseConfigured } from './lib/supabase'
import { AlertsPage } from './pages/AlertsPage'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { TripsPage } from './pages/TripsPage'
import { VehicleDetailsPage } from './pages/VehicleDetailsPage'
import { VehiclesPage } from './pages/VehiclesPage'

export default function App() {
  if (!isSupabaseConfigured) return <ConfigMissing />
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="vehicles" element={<VehiclesPage />} />
              <Route path="vehicles/:vehicleId" element={<VehicleDetailsPage />} />
              <Route path="trips" element={<TripsPage />} />
              <Route path="alerts" element={<AlertsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
