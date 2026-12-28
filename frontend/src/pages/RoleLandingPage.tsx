import { useAuth } from '../features/auth/authContext'
import type { Role } from '../types'

const COPY: Record<Role, { title: (name: string) => string; subtitle: string }> = {
  client: {
    title: (name) => `Hola, ${name} 👋`,
    subtitle: '¿Listo para entrenar?',
  },
  trainer: {
    title: (name) => `Hola, ${name} 👋`,
    subtitle: 'Resumen del día para tus clientes',
  },
  admin: {
    title: () => 'Panel de STADIO',
    subtitle: 'Resumen de la actividad de STADIO',
  },
  reception: {
    title: () => 'Panel de STADIO',
    subtitle: 'Resumen de la actividad de STADIO',
  },
  maintenance: {
    title: () => 'Incidencias',
    subtitle: 'Avisos de incidencias para reparar y cerrar cuando estén solucionadas.',
  },
}

//se encarga de imprimir el mensaje de entrada según el perfil, que esta configurado arriba
export function RoleLandingPage({ role, title }: { role: Role; title?: string }) {
  const { user } = useAuth()
  const firstName = (user?.name ?? '').split(' ')[0] || 'STADIO'
  const copy = COPY[role]

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          {title ?? copy.title(firstName)}
        </h1>
        {!title && (
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">{copy.subtitle}</p>
        )}
      </div>
    </div>
  )
}
