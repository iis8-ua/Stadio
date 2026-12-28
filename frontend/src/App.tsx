import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider'
import { RequireAdminTwoFactor } from './features/auth/RequireAdminTwoFactor'
import { RequireProfile } from './features/auth/RequireProfile'
import { RequireRole } from './features/auth/RequireRole'
import { AccountActivationPage } from './pages/AccountActivationPage'
import { AdminProfile } from './pages/AdminProfile'
import { ClientProfile } from './pages/ClientProfile'
import { AdminSettings } from './pages/admin/AdminSettings'
import { EmailVerificationPage } from './pages/EmailVerificationPage'
import { LoginPage } from './pages/LoginPage'
import { MaintenanceProfile } from './pages/MaintenanceProfile'
import { PasswordRecoveryPage } from './pages/PasswordRecoveryPage'
import { RoleLandingPage } from './pages/RoleLandingPage'
import { TrainerProfile } from './pages/TrainerProfile'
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
          <Route path="/activate-account" element={<AccountActivationPage />} />
          <Route path="/reset-password" element={<PasswordRecoveryPage />} />
          <Route path="/verify-email" element={<EmailVerificationPage />} />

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
            <Route path="profile" element={<ClientProfile />} />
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
            <Route path="profile" element={<TrainerProfile />} />
            <Route
              path="clients"
              element={
                <RequireProfile profile="personal">
                  <RoleLandingPage role="trainer" title="Clientes" />
                </RequireProfile>
              }
            />
            <Route
              path="classes"
              element={
                <RequireProfile profile="class_instructor">
                  <RoleLandingPage role="trainer" title="Clases" />
                </RequireProfile>
              }
            />
            <Route
              path="sports-classes"
              element={
                <RequireProfile profile="sports_monitor">
                  <RoleLandingPage role="trainer" title="Clases" />
                </RequireProfile>
              }
            />
            <Route
              path="floor"
              element={
                <RequireProfile profile="fitness_instructor">
                  <RoleLandingPage role="trainer" title="Sala" />
                </RequireProfile>
              }
            />
            <Route
              path="ai"
              element={
                <RequireProfile profile={['personal', 'fitness_instructor', 'sports_monitor']}>
                  <RoleLandingPage role="trainer" title="IA" />
                </RequireProfile>
              }
            />
          </Route>

          <Route
            path="/admin"
            element={
              <RequireRole role={['admin', 'reception']}>
                <RequireAdminTwoFactor>
                  <AdminLayout />
                </RequireAdminTwoFactor>
              </RequireRole>
            }
          >
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<RoleLandingPage role="admin" />} />
            <Route path="profile" element={<AdminProfile />} />
            <Route
              path="settings"
              element={
                <RequireRole role="admin">
                  <AdminSettings />
                </RequireRole>
              }
            />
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
            <Route path="profile" element={<MaintenanceProfile />} />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
