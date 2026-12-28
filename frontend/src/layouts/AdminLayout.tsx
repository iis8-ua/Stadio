import {
  Award,
  Bell,
  Building2,
  CalendarDays,
  LayoutDashboard,
  Megaphone,
  Settings,
  Ticket,
  Trophy,
  User,
  UserCog,
  Users,
} from 'lucide-react'
import { LayoutShell } from './LayoutShell'
import type { NavItem } from '../components/Sidebar'
import { useAuth } from '../features/auth/authContext'
import { initialsForName } from '../utils/user'

const navItems: NavItem[] = [
  { to: '/admin/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/admin/notifications', label: 'Notificaciones', icon: Bell, permission: 'notificaciones.ver' },
  { to: '/admin/clients', label: 'Clientes', icon: Users, permission: 'clientes.ver' },
  { to: '/admin/employees', label: 'Empleados', icon: UserCog, permission: 'empleados.gestionar' },
  { to: '/admin/classes', label: 'Clases', icon: CalendarDays, permission: 'clases.gestionar' },
  { to: '/admin/bookings', label: 'Reservas', icon: Ticket, permission: 'reservas.gestionar' },
  { to: '/admin/sports', label: 'Deportes', icon: Trophy, permission: 'deportes.ver_reservas' },
  { to: '/admin/community', label: 'Comunidad', icon: Award },
  { to: '/admin/facilities', label: 'Instalaciones', icon: Building2, permission: 'instalaciones.ver' },
  { to: '/admin/promotions', label: 'Promociones', icon: Megaphone, permission: 'promociones.ver' },
  { to: '/admin/settings', label: 'Configuración', icon: Settings, permission: 'config.editar' },
  { to: '/admin/profile', label: 'Perfil', icon: User },
]

export function AdminLayout() {
  const { role, user } = useAuth()
  const isReception = role === 'reception'
  const name = user?.name ?? (isReception ? 'Recepción' : 'Administración')

  return (
    <LayoutShell
      navItems={navItems}
      userName={name}
      userRole={isReception ? 'Recepción' : 'Administración'}
      initials={initialsForName(name)}
      color={isReception ? '#0d9488' : '#111111'}
      avatar={user?.avatarUrl ?? undefined}
      profileTo="/admin/profile"
    />
  )
}
