import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LoadingState } from '../../components/AsyncState'
import type { Role } from '../../types'
import { homeForRole, useAuth } from './authContext'

interface RequireRoleProps {
  role: Role | Role[]
  children: ReactNode
}

export function RequireRole({ role, children }: RequireRoleProps) {
  const { role: currentRole, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <LoadingState />
  }

  if (currentRole === null) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  const allowed = Array.isArray(role) ? role : [role]
  if (!allowed.includes(currentRole)) {
    return <Navigate to={homeForRole(currentRole)} replace />
  }

  return <>{children}</>
}
