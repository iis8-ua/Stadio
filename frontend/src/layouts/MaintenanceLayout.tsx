import { AlertTriangle, Bell, User, Wrench } from 'lucide-react'
import { LayoutShell } from './LayoutShell'
import type { NavItem } from '../components/Sidebar'
import { useAuth } from '../features/auth/authContext'
import { initialsForName } from '../utils/user'

const navItems: NavItem[] = [
  { to: '/maintenance/incidents', label: 'Incidencias', icon: AlertTriangle },
  { to: '/maintenance/notifications', label: 'Notificaciones', icon: Bell },
  { to: '/maintenance/equipment', label: 'Equipos', icon: Wrench },
  { to: '/maintenance/profile', label: 'Perfil', icon: User },
]

export function MaintenanceLayout() {
  const { user } = useAuth()
  const name = user?.name ?? 'Mantenimiento'

  return (
    <LayoutShell
      navItems={navItems}
      userName={name}
      userRole="Mantenimiento"
      initials={initialsForName(name)}
      color="#475569"
      avatar={user?.avatarUrl ?? undefined}
      profileTo="/maintenance/profile"
    />
  )
}
