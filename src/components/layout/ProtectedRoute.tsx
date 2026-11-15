import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../lib/authContext'
import { Loading } from '../ui/States'

export function ProtectedRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loading label="Restoring session…" />
      </div>
    )
  }
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}
