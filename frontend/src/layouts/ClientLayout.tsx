import {
  Bell,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Dumbbell,
  LayoutDashboard,
  Megaphone,
  TrendingUp,
  Trophy,
  User,
  Users,
} from 'lucide-react'
import { LayoutShell } from './LayoutShell'
import { useAuth } from '../features/auth/authContext'
import { initialsForName } from '../utils/user'

const navItems = [
  { to: '/client/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/client/notifications', label: 'Notificaciones', icon: Bell },
  { to: '/client/training', label: 'Entrenamiento', icon: Dumbbell },
  { to: '/client/exercises', label: 'Biblioteca', icon: BookOpen },
  { to: '/client/progress', label: 'Progreso', icon: TrendingUp },
  { to: '/client/community', label: 'Comunidad', icon: Users },
  { to: '/client/promotions', label: 'Promociones', icon: Megaphone },
  { to: '/client/bookings', label: 'Clases', icon: CalendarDays, permission: 'reservas.reservar' },
  { to: '/client/reservations', label: 'Reservas', icon: CalendarClock },
  { to: '/client/sports', label: 'Deportes', icon: Trophy },
  { to: '/client/profile', label: 'Perfil', icon: User },
]

export function ClientLayout() {
  const { user } = useAuth()
  const name = user?.name ?? 'Cliente'

  return (
    <LayoutShell
      navItems={navItems}
      userName={name}
      userRole="Cliente"
      initials={initialsForName(name)}
      color="#2563eb"
      avatar={user?.avatarUrl ?? undefined}
      profileTo="/client/profile"
    />
  )
}
