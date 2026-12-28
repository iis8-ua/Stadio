import { useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Menu, Moon, Sun } from 'lucide-react'
import { SidebarContent } from '../components/Sidebar'
import type { NavItem } from '../components/Sidebar'
import { NotificationBell } from '../components/NotificationBell'
import { ErrorBoundary, RouteAsync } from '../components/RouteAsync'
import { ProfileMenu } from '../components/ProfileMenu'
import { Confirmation } from '../components/Confirmation'
import { useAuth } from '../features/auth/authContext'
import { useTheme } from '../hooks/useTheme'
import { useSwipe } from '../hooks/useSwipe'
import { useIdleTimer } from '../hooks/useIdleTimer'
import type { AppNotification } from '../types/notifications'

const AVAILABLE_ROUTES = new Set([
  '/client/dashboard',
  '/client/profile',
  '/trainer/dashboard',
  '/trainer/profile',
  '/trainer/clients',
  '/trainer/classes',
  '/trainer/sports-classes',
  '/trainer/floor',
  '/trainer/ai',
  '/admin/dashboard',
  '/admin/profile',
  '/admin/settings',
  '/maintenance/incidents',
  '/maintenance/profile',
])

interface LayoutShellProps {
  navItems: NavItem[]
  userName: string
  userRole: string
  initials: string
  color: string
  profileTo: string
  avatar?: string
  headerExtra?: ReactNode
  notifications?: AppNotification[]
  idleTimeoutMinutes?: number
}

export function LayoutShell({
  navItems,
  userName,
  userRole,
  initials,
  color,
  profileTo,
  avatar,
  headerExtra,
  notifications = [],
  idleTimeoutMinutes = 30,
}: LayoutShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { role, logout, trainerProfile, permissions } = useAuth()
  const visibleNav = useMemo(() => {
    return navItems.filter((item) => {
      if (!AVAILABLE_ROUTES.has(item.to)) return false
      if (item.permission && !permissions.includes(item.permission)) return false
      if (item.profiles && role === 'trainer') {
        return trainerProfile !== null && item.profiles.includes(trainerProfile)
      }
      return true
    })
  }, [navItems, permissions, role, trainerProfile])
  const { isDark, toggleTheme } = useTheme()
  const location = useLocation()
  const drawerSwipe = useSwipe(
    () => setDrawerOpen(false),
    () => {},
  )

  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen])

  const handleLogout = () => {
    void logout()
  }

  const [idleWarning, setIdleWarning] = useState(false)
  const resetIdle = useIdleTimer({
    timeoutMs: idleTimeoutMinutes * 60 * 1000,
    warnMs: 60 * 1000,
    onWarn: () => setIdleWarning(true),
    onTimeout: handleLogout,
    enabled: role !== null && idleTimeoutMinutes > 0,
  })

  const notificationsRoute =
    role === 'admin'
      ? '/admin/notifications'
      : role === 'client'
        ? '/client/notifications'
        : role === 'trainer'
          ? '/trainer/notifications'
          : role === 'maintenance'
            ? '/maintenance/notifications'
            : undefined
  const viewAllTo =
    notificationsRoute && AVAILABLE_ROUTES.has(notificationsRoute)
      ? notificationsRoute
      : undefined

  const sidebar = (
    <SidebarContent
      items={visibleNav}
      onNavigate={() => setDrawerOpen(false)}
      onLogout={handleLogout}
      userName={userName}
      userRole={userRole}
      initials={initials}
      color={color}
      avatar={avatar}
    />
  )

  return (
    <div className="min-h-screen bg-stadio-gray-light dark:bg-stadio-black">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-stadio-red focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido
      </a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-gray-100 bg-white dark:border-white/10 dark:bg-stadio-black lg:block">
        {sidebar}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <aside
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-xl dark:bg-stadio-black"
            {...drawerSwipe}
          >
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-gray-100 bg-stadio-gray-light/80 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-white/10 dark:bg-stadio-black/80">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/70 dark:hover:bg-white/10 lg:hidden"
                aria-label="Abrir menú"
                aria-expanded={drawerOpen}
              >
                <Menu size={22} />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {headerExtra}
              <button
                onClick={toggleTheme}
                className="rounded-lg p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/70 dark:hover:bg-white/10"
                aria-label="Cambiar tema"
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <NotificationBell
                notifications={notifications}
                localReadState={false}
                viewAllTo={viewAllTo}
              />
              <ProfileMenu
                initials={initials}
                color={color}
                avatar={avatar}
                name={userName}
                role={userRole}
                profileTo={profileTo}
                onLogout={handleLogout}
              />
            </div>
          </div>
        </header>

        <main
          id="contenido"
          className="mx-auto max-w-7xl px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 lg:px-8 lg:pb-8 lg:pt-8"
        >
          <ErrorBoundary key={location.pathname}>
            <RouteAsync>
              <Outlet />
            </RouteAsync>
          </ErrorBoundary>
        </main>
      </div>

      <Confirmation
        open={idleWarning}
        title="Sesión a punto de expirar"
        message="Has estado inactivo un tiempo. Tu sesión se cerrará automáticamente por seguridad."
        confirmLabel="Seguir conectado"
        cancelLabel="Cerrar sesión"
        onConfirm={() => {
          setIdleWarning(false)
          resetIdle()
        }}
        onCancel={handleLogout}
      />
    </div>
  )
}
