import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AvatarUpload } from './AvatarUpload'

function selectFile(file: File) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement
  fireEvent.change(input, { target: { files: [file] } })
}

describe('AvatarUpload', () => {
  it('muestra las iniciales sin avatar y envía un archivo JPG válido', () => {
    const onSelect = vi.fn()
    render(<AvatarUpload initials="CP" onSelect={onSelect} />)

    expect(screen.getByText('CP')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Subir foto de perfil' })).toBeInTheDocument()

    const file = new File(['imagen'], 'avatar.jpg', { type: 'image/jpeg' })
    selectFile(file)

    expect(onSelect).toHaveBeenCalledWith(file)
  })

  it('rechaza formatos no permitidos y archivos mayores de 2 MB', () => {
    const onSelect = vi.fn()
    const onError = vi.fn()
    render(<AvatarUpload initials="CP" onSelect={onSelect} onError={onError} />)

    const invalidType = new File(['texto'], 'avatar.txt', { type: 'text/plain' })
    selectFile(invalidType)
    expect(onError).toHaveBeenCalledWith('El archivo debe ser una imagen JPG, PNG o WebP')

    const oversized = new File(['x'], 'grande.png', { type: 'image/png' })
    Object.defineProperty(oversized, 'size', { value: 2 * 1024 * 1024 + 1 })
    selectFile(oversized)
    expect(onError).toHaveBeenCalledWith('La imagen no puede superar 2 MB')

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('muestra la imagen actual y permite quitarla', () => {
    const onRemove = vi.fn()
    render(
      <AvatarUpload
        initials="CP"
        src="http://localhost:8000/storage/avatars/avatar.jpg"
        onSelect={vi.fn()}
        onRemove={onRemove}
      />,
    )

    expect(document.querySelector('img')).toHaveAttribute(
      'src',
      'http://localhost:8000/storage/avatars/avatar.jpg',
    )

    fireEvent.click(screen.getByRole('button', { name: 'Quitar foto de perfil' }))

    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
