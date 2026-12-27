import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ProfileMenu } from './ProfileMenu'

function renderMenu(onLogout = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={['/client/dashboard']}>
      <Routes>
        <Route
          path="/client/dashboard"
          element={
            <ProfileMenu
              initials="CP"
              name="Cliente Prueba"
              role="Cliente"
              profileTo="/client/profile"
              onLogout={onLogout}
            />
          }
        />
        <Route path="/client/profile" element={<p>Perfil de cliente</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProfileMenu', () => {
  it('abre el menú, muestra identidad y navega al perfil', async () => {
    renderMenu()

    fireEvent.click(screen.getByRole('button', { name: 'Menú de perfil' }))

    expect(screen.getByText('Cliente Prueba')).toBeInTheDocument()
    expect(screen.getByText('Cliente')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /ir al perfil/i }))

    expect(await screen.findByText('Perfil de cliente')).toBeInTheDocument()
  })

  it('cierra el menú y solicita el cierre de sesión', () => {
    const onLogout = vi.fn()
    renderMenu(onLogout)

    fireEvent.click(screen.getByRole('button', { name: 'Menú de perfil' }))
    fireEvent.click(screen.getByRole('button', { name: /cerrar sesión/i }))

    expect(onLogout).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /cerrar sesión/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Menú de perfil' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
