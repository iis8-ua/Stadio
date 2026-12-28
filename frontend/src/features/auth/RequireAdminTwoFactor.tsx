import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './authContext'

export function RequireAdminTwoFactor({ children }: { children: ReactNode }) {
  const { role, user } = useAuth()
  const location = useLocation()

  if (role === 'admin' && user?.twoFactorEnabled !== true) {
    if (location.pathname === '/admin/settings') {
      return <>{children}</>
    }

    return <Navigate to="/admin/settings" replace />
  }

  return <>{children}</>
}
