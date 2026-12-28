import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '../features/auth/authContext'
import { ToastProvider } from '../hooks/ToastProvider'
import { LoginPage } from './LoginPage'

const loginMock = vi.fn()

function renderLogin(initialPath = '/login') {
  const authValue: AuthContextValue = {
    user: null,
    role: null,
    trainerProfile: null,
    trainerProfiles: [],
    permissions: [],
    logout: vi.fn(),
    setTrainerProfile: vi.fn(),
    login: loginMock,
  }

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthContext.Provider value={authValue}>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/client/dashboard" element={<p>Dashboard cliente</p>} />
            <Route path="/trainer/dashboard" element={<p>Dashboard personal</p>} />
            <Route path="/admin/dashboard" element={<p>Panel administración</p>} />
            <Route path="/maintenance/incidents" element={<p>Portal mantenimiento</p>} />
          </Routes>
        </ToastProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    loginMock.mockReset()
  })

  it('muestra la estructura y textos del mockup sin accesos demo', () => {
    renderLogin()

    expect(screen.getByRole('heading', { name: 'Bienvenido de nuevo' })).toBeInTheDocument()
    expect(screen.getByText('Inicia sesión para continuar en STADIO')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument()
    expect(screen.getByLabelText('Recordarme')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'INICIAR SESIÓN' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '¿Has olvidado tu contraseña?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cambiar tema' })).toBeInTheDocument()
    expect(screen.queryByText(/entra como demo/i)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /entrar como/i })).not.toBeInTheDocument()
  })

  it.each([
    ['client', '/login', 'Dashboard cliente'],
    ['trainer', '/login', 'Dashboard personal'],
    ['admin', '/login', 'Panel administración'],
    ['maintenance', '/login', 'Portal mantenimiento'],
  ])('redirige al espacio del rol %s tras iniciar sesión', async (role, path, expectedText) => {
    loginMock.mockResolvedValue({
      user: {
        id: '1',
        email: 'usuario@stadio.test',
        name: 'Usuario Prueba',
        role,
        trainerProfiles: [],
        activeProfile: null,
        emailVerified: true,
        twoFactorEnabled: false,
      },
    })

    renderLogin(path)
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'usuario@stadio.test' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'INICIAR SESIÓN' }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith('usuario@stadio.test', 'password')
    })
    expect(await screen.findByText(expectedText)).toBeInTheDocument()
  })

  it('valida campos vacíos antes de llamar a la API', async () => {
    renderLogin()

    fireEvent.click(screen.getByRole('button', { name: 'INICIAR SESIÓN' }))

    expect(loginMock).not.toHaveBeenCalled()
    expect(await screen.findByText('Introduce tu correo electrónico')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'usuario@stadio.test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'INICIAR SESIÓN' }))

    expect(loginMock).not.toHaveBeenCalled()
    expect(await screen.findByText('Introduce tu contraseña')).toBeInTheDocument()
  })

  it('muestra el error devuelto por la API sin abandonar el login', async () => {
    loginMock.mockRejectedValue(new Error('Las credenciales no son correctas.'))

    renderLogin()
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'usuario@stadio.test' },
    })
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'incorrecta' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'INICIAR SESIÓN' }))

    expect(await screen.findByText('Las credenciales no son correctas.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bienvenido de nuevo' })).toBeInTheDocument()
  })

  it('permite mostrar y ocultar la contraseña', () => {
    renderLogin()

    const passwordInput = screen.getByLabelText('Contraseña')
    expect(passwordInput).toHaveAttribute('type', 'password')

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(passwordInput).toHaveAttribute('type', 'text')

    fireEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }))
    expect(passwordInput).toHaveAttribute('type', 'password')
  })
})
