import { Bell, Car, LayoutDashboard, LogOut, Menu, Route as RouteIcon, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../lib/authContext'

const NAV = [
  { to: '/', label: 'Fleet Overview', icon: LayoutDashboard, end: true },
  { to: '/vehicles', label: 'Vehicles', icon: Car, end: false },
  { to: '/trips', label: 'Trip History', icon: RouteIcon, end: false },
  { to: '/alerts', label: 'Alerts', icon: Bell, end: false },
]

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-7 w-7 items-center justify-center rounded bg-accent text-sm font-bold text-white">F</div>
      <span className="text-sm font-semibold tracking-tight">FleetOps</span>
    </div>
  )
}

export function AppLayout() {
  const { session, signOut } = useAuth()
  const [open, setOpen] = useState(false) // mobile drawer
  const [signOutError, setSignOutError] = useState<string | null>(null)

  const handleSignOut = () => signOut().catch((e: Error) => setSignOutError(e.message))

  return (
    <div className="flex h-full">
      {open && <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r bg-panel transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b px-4">
          <Brand />
          <button className="btn-ghost h-8 w-8 p-0 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex h-9 items-center gap-2.5 rounded px-3 text-sm transition-colors ${
                  isActive ? 'bg-accent-soft font-medium text-accent-hover' : 'text-muted hover:bg-raised hover:text-fg'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t p-3 text-xs text-subtle">Delhi NCR operations</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-panel px-4">
          <div className="flex items-center gap-3">
            <button className="btn-ghost h-8 w-8 p-0 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-4 w-4" />
            </button>
            <span className="hidden text-sm text-muted sm:block">Operations console</span>
          </div>
          <div className="flex items-center gap-3">
            {signOutError && <span className="text-xs text-severity-critical">{signOutError}</span>}
            <span className="hidden max-w-[220px] truncate text-sm text-muted sm:block">{session?.user.email}</span>
            <button className="btn-secondary h-8" onClick={handleSignOut}>
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
