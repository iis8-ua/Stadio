import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider'
import { RequireRole } from './features/auth/RequireRole'
import { LoginPage } from './pages/LoginPage'
import { RoleLandingPage } from './pages/RoleLandingPage'
import { ClientLayout } from './layouts/ClientLayout'
import { TrainerLayout } from './layouts/TrainerLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { MaintenanceLayout } from './layouts/MaintenanceLayout'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/client"
            element={
              <RequireRole role="client">
                <ClientLayout />
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<RoleLandingPage role="client" />} />
          </Route>

          <Route
            path="/trainer"
            element={
              <RequireRole role="trainer">
                <TrainerLayout />
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<RoleLandingPage role="trainer" />} />
          </Route>

          <Route
            path="/admin"
            element={
              <RequireRole role={['admin', 'reception']}>
                <AdminLayout />
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<RoleLandingPage role="admin" />} />
          </Route>

          <Route
            path="/maintenance"
            element={
              <RequireRole role="maintenance">
                <MaintenanceLayout />
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="incidents" replace />} />
            <Route path="incidents" element={<RoleLandingPage role="maintenance" />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
