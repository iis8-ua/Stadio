import {
  Activity,
  Bell,
  BookOpen,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Medal,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react'
import { LayoutShell } from './LayoutShell'
import type { NavItem } from '../components/Sidebar'
import { trainerProfileLabel, useAuth } from '../features/auth/authContext'
import { TRAINER_PROFILE_SHORT_LABELS } from '../features/trainer/trainerProfiles'
import { useToast } from '../hooks/useToast'
import type { TrainerProfile } from '../types'
import { initialsForName } from '../utils/user'

const navItems: NavItem[] = [
  { to: '/trainer/dashboard', label: 'Inicio', icon: LayoutDashboard },
  { to: '/trainer/notifications', label: 'Notificaciones', icon: Bell },
  { to: '/trainer/clients', label: 'Clientes', icon: Users, profiles: ['personal'] },
  { to: '/trainer/sessions', label: 'Sesiones', icon: CalendarClock, profiles: ['personal'] },
  { to: '/trainer/workouts', label: 'Rutinas', icon: ClipboardList, profiles: ['personal'] },
  { to: '/trainer/exercises', label: 'Biblioteca', icon: BookOpen, profiles: ['personal'] },
  {
    to: '/trainer/classes',
    label: 'Clases',
    icon: CalendarDays,
    permission: 'clases.gestionar',
    profiles: ['class_instructor'],
  },
  {
    to: '/trainer/sports-classes',
    label: 'Clases',
    icon: Trophy,
    permission: 'deportes.ver_reservas',
    profiles: ['sports_monitor'],
  },
  {
    to: '/trainer/tournaments',
    label: 'Torneos',
    icon: Medal,
    permission: 'deportes.ver_reservas',
    profiles: ['sports_monitor'],
  },
  {
    to: '/trainer/floor',
    label: 'Sala',
    icon: Activity,
    permission: 'sala.gestionar',
    profiles: ['fitness_instructor'],
  },
  { to: '/trainer/schedule', label: 'Horarios', icon: Clock },
  {
    to: '/trainer/ai',
    label: 'IA',
    icon: Sparkles,
    permission: 'ia.usar',
    profiles: ['personal', 'fitness_instructor', 'sports_monitor'],
  },
  { to: '/trainer/profile', label: 'Perfil', icon: User },
]

export function TrainerLayout() {
  const { user, trainerProfile, trainerProfiles, setTrainerProfile } = useAuth()
  const { notify } = useToast()
  const name = user?.name ?? 'Entrenador'

  const profileSwitch =
    trainerProfiles.length > 1 ? (
      <label className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-1.5 py-1 dark:border-white/15 dark:bg-white/5 sm:px-2.5 sm:py-1.5">
        <span className="hidden text-[10px] font-bold uppercase tracking-wider text-stadio-gray sm:inline">
          Vista
        </span>
        <select
          value={trainerProfile ?? trainerProfiles[0]}
          onChange={(event) => {
            const profile = event.target.value as TrainerProfile
            const select = event.currentTarget
            const previous = trainerProfile ?? trainerProfiles[0] ?? null
            Promise.resolve(setTrainerProfile(profile)).catch(() => {
              select.value = previous ?? ''
              notify('No se ha podido cambiar el perfil activo.', 'error')
            })
          }}
          className="max-w-[5.5rem] bg-transparent text-[11px] font-semibold text-stadio-black focus:outline-none dark:text-white sm:max-w-[7rem] sm:text-xs"
          aria-label="Cambiar de rol"
          title="Cambia el rol con el que navegas por el portal"
        >
          {trainerProfiles.map((profile) => (
            <option key={profile} value={profile}>
              {TRAINER_PROFILE_SHORT_LABELS[profile]}
            </option>
          ))}
        </select>
      </label>
    ) : null

  return (
    <LayoutShell
      navItems={navItems}
      userName={name}
      userRole={trainerProfileLabel(trainerProfile)}
      initials={initialsForName(name)}
      color="#d71920"
      avatar={user?.avatarUrl ?? undefined}
      profileTo="/trainer/profile"
      headerExtra={profileSwitch}
    />
  )
}
