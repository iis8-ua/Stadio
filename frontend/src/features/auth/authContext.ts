import { createContext, useContext } from 'react'
import type { Role, TrainerProfile } from '../../types'

export interface AuthUserSummary {
  id: string
  name: string
  email: string
  role: Role
  trainerProfiles: TrainerProfile[]
  activeProfile?: TrainerProfile | null
  avatarUrl?: string | null
  clientId?: string | null
  employeeId?: string | null
}

export interface AuthContextValue {
  user: AuthUserSummary | null
  role: Role | null
  trainerProfile: TrainerProfile | null
  trainerProfiles: TrainerProfile[]
  permissions: string[]
  logout: () => void
  setTrainerProfile: (profile: TrainerProfile) => void | Promise<void>
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  role: null,
  trainerProfile: null,
  trainerProfiles: [],
  permissions: [],
  logout: () => {},
  setTrainerProfile: () => {},
})

export function useAuth() {
  return useContext(AuthContext)
}

export function homeForRole(role: Role): string {
  if (role === 'trainer') return '/trainer/dashboard'
  if (role === 'admin' || role === 'reception') return '/admin/dashboard'
  if (role === 'maintenance') return '/maintenance/incidents'
  return '/client/dashboard'
}

export function trainerProfileLabel(profile: TrainerProfile | null): string {
  if (profile === 'class_instructor') return 'Instructor de clases'
  if (profile === 'fitness_instructor') return 'Instructor de fitness'
  if (profile === 'sports_monitor') return 'Monitor deportivo'
  return 'Entrenador personal'
}
