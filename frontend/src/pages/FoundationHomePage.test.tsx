import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { AppShell } from '../components/layout/AppShell'
import { FoundationHomePage } from './FoundationHomePage'

function renderFoundation() {
  return render(
    <AppShell>
      <FoundationHomePage />
    </AppShell>,
  )
}

describe('FoundationHomePage', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
    localStorage.setItem('stadio.theme', 'light')
  })

  it('muestra la pantalla inicial en español con la identidad de STADIO', () => {
    renderFoundation()

    expect(screen.getByText('STADIO')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: /fundación técnica/i })).toBeInTheDocument()
    expect(screen.getByText(/base del proyecto/i)).toBeInTheDocument()
    expect(screen.getByText('Entorno reproducible')).toBeInTheDocument()
    expect(screen.getByText('Contrato OpenAPI')).toBeInTheDocument()
    expect(screen.getByText('Calidad automatizada')).toBeInTheDocument()
    expect(screen.getByText('Cargando…')).toBeInTheDocument()
    expect(screen.getByText('Sin datos todavía')).toBeInTheDocument()
    expect(screen.getByText('No se pudo cargar la información')).toBeInTheDocument()
  })

  it('alterna el modo claro/oscuro y persiste solo la preferencia visual', () => {
    renderFoundation()

    fireEvent.click(screen.getByRole('button', { name: /activar modo oscuro/i }))
    expect(document.documentElement).toHaveClass('dark')
    expect(localStorage.getItem('stadio.theme')).toBe('dark')
    expect(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))).toEqual([
      'stadio.theme',
    ])

    fireEvent.click(screen.getByRole('button', { name: /activar modo claro/i }))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('stadio.theme')).toBe('light')
  })
})
