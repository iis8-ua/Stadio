import { Card, CardBody, CardHeader } from '../components/Card'
import { Badge } from '../components/Badge'
import { EmptyState, ErrorState, LoadingState } from '../components/AsyncState'

const pillars = [
  {
    title: 'Entorno reproducible',
    description:
      'API, base de datos, worker, scheduler y aplicación web arrancan juntos con Docker Compose.',
    badge: 'Activo',
  },
  {
    title: 'Contrato OpenAPI',
    description:
      'El contrato docs/api/openapi.yaml es la fuente de verdad y genera los tipos TypeScript.',
    badge: 'Validado',
  },
  {
    title: 'Calidad automatizada',
    description:
      'Lint, tipos, pruebas, build y validación del contrato se ejecutan en local y en integración continua.',
    badge: 'En marcha',
  },
]

export function FoundationHomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-white/5">
        <Badge variant="info">Fundación técnica</Badge>
        <h1 className="mt-4 max-w-3xl text-3xl font-black tracking-tight text-stadio-black sm:text-4xl dark:text-white">
          Fundación técnica de STADIO
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stadio-gray-dark sm:text-base dark:text-white/70">
          Base del proyecto lista para construir los módulos de gestión del gimnasio. Esta pantalla
          inicial solo presenta la identidad visual y los cimientos técnicos de la aplicación.
        </p>
      </section>

      <section aria-labelledby="pilares-title" className="space-y-4">
        <div>
          <h2
            id="pilares-title"
            className="text-lg font-bold text-stadio-black dark:text-white"
          >
            Base técnica
          </h2>
          <p className="text-sm text-stadio-gray dark:text-white/50">
            Pilares de la fundación del proyecto.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {pillars.map((pillar) => (
            <Card key={pillar.title}>
              <CardHeader
                title={pillar.title}
                subtitle="Pilar de la fundación"
                action={<Badge variant="success">{pillar.badge}</Badge>}
              />
              <CardBody>
                <p className="text-sm leading-relaxed text-stadio-gray-dark dark:text-white/70">
                  {pillar.description}
                </p>
              </CardBody>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="estados-title" className="space-y-4">
        <div>
          <h2 id="estados-title" className="text-lg font-bold text-stadio-black dark:text-white">
            Estados base de la interfaz
          </h2>
          <p className="text-sm text-stadio-gray dark:text-white/50">
            Muestras de los estados comunes que reutilizarán los módulos funcionales.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader title="Carga" subtitle="Indicador de espera" />
            <CardBody>
              <LoadingState />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Vacío" subtitle="Sin contenido" />
            <CardBody>
              <EmptyState message="Sin datos todavía" />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Error" subtitle="Con reintento" />
            <CardBody>
              <ErrorState message="No se pudo cargar la información" />
            </CardBody>
          </Card>
        </div>
      </section>
    </div>
  )
}
