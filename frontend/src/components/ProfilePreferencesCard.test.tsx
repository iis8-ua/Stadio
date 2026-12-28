import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '../hooks/ToastProvider'
import { setThemeMode } from '../hooks/useTheme'
import { ProfilePreferencesCard } from './ProfilePreferencesCard'
import { DEFAULT_PREFERENCES, type ProfilePreferences } from '../features/profile/usePreferences'

function renderCard(
  preferences: ProfilePreferences = DEFAULT_PREFERENCES,
  onPreferencesChange = vi.fn(),
) {
  return render(
    <ToastProvider>
      <ProfilePreferencesCard
        preferences={preferences}
        onPreferencesChange={onPreferencesChange}
      />
    </ToastProvider>,
  )
}

describe('ProfilePreferencesCard', () => {
  beforeEach(() => {
    localStorage.clear()
    setThemeMode('light')
  })

  it('muestra preferencias reales y guarda idioma, unidad y notificaciones', async () => {
    const onPreferencesChange = vi.fn(async () => undefined)
    renderCard(DEFAULT_PREFERENCES, onPreferencesChange)

    expect(screen.getByText('PREFERENCIAS')).toBeInTheDocument()
    expect(screen.getByLabelText('Idioma')).toHaveValue('es')
    expect(screen.getByLabelText('Unidad de peso')).toHaveValue('kg')

    fireEvent.change(screen.getByLabelText('Idioma'), { target: { value: 'en' } })
    await waitFor(() =>
      expect(onPreferencesChange).toHaveBeenCalledWith({
        ...DEFAULT_PREFERENCES,
        language: 'en',
      }),
    )
    expect(await screen.findByText('Preferencia de idioma guardada')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Unidad de peso'), { target: { value: 'lb' } })
    await waitFor(() =>
      expect(onPreferencesChange).toHaveBeenCalledWith({
        ...DEFAULT_PREFERENCES,
        weightUnit: 'lb',
      }),
    )

    fireEvent.click(screen.getByRole('switch', { name: 'Avisos por correo' }))

    await waitFor(() =>
      expect(onPreferencesChange).toHaveBeenCalledWith({
        ...DEFAULT_PREFERENCES,
        notifications: {
          ...DEFAULT_PREFERENCES.notifications,
          email: false,
        },
      }),
    )
  })

  it('sincroniza el modo oscuro con las preferencias', async () => {
    const onPreferencesChange = vi.fn(async () => undefined)
    renderCard({ ...DEFAULT_PREFERENCES, theme: 'light' }, onPreferencesChange)

    fireEvent.click(screen.getByRole('switch', { name: 'Modo oscuro' }))

    expect(document.documentElement).toHaveClass('dark')
    await waitFor(() =>
      expect(onPreferencesChange).toHaveBeenCalledWith({
        ...DEFAULT_PREFERENCES,
        theme: 'dark',
      }),
    )
  })
})
