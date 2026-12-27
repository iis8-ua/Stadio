import {
  ArrowRight,
  BadgePercent,
  Clock,
  Dumbbell,
  Info,
  Sparkles,
  Users,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";

const BOX_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/352615aa-9034-49db-a431-f6d9a0001e27/Clases+de+calistenia+y+cross+training+en+Alicante+para+principiantes.jpg";

const ACTIVITIES = [
  {
    title: "Cross Fitness",
    description:
      "Entrenamientos funcionales grupales de alta intensidad para mejorar fuerza, resistencia y forma física.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/471e347d-c9a7-4350-8502-ae0ba4727edb/Box+de+crossfit+en+Alicante-Cabo+Huertas+Stadio+Cross+training.jpg",
  },
  {
    title: "Calistenia",
    description:
      "Trabajo de fuerza, equilibrio y control corporal utilizando el propio peso corporal.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/3bdeed19-718a-4aa8-8a83-a2d3dd2d795d/Box+de+calistenia+en+Alicante-Cabo+Huertas+Stadio+Cross+Training.jpg",
  },
  {
    title: "Hyrox",
    description:
      "Entrenamiento y preparación para la disciplina que combina carrera y ejercicios funcionales.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/40707582-0c19-49a8-b374-af3cb89a65c3/Entrena+Hyrox+en+Alicante-Cabo+Huertas+Stadio+Cross+training.jpg",
  },
];

const RATES = [
  { label: "Ilimitada", socio: 70, noSocio: 80 },
  { label: "8 clases", socio: 50, noSocio: 60 },
  { label: "4 clases", socio: 30, noSocio: 40 },
  { label: "Open Box", socio: 30, noSocio: 60 },
  { label: "Bono 10 clases", socio: 80, noSocio: 90 },
  { label: "Bono 5 clases", socio: 50, noSocio: 55 },
];

const FORM_URL =
  "https://www.stadioclubdeportivo.com/formulario-de-inscripcin-y-contacto-stadio-cross-training";
const RATES_URL =
  "https://www.stadioclubdeportivo.com/s/tarifas-BOX-STADIO-CROSS-TRAINING-ALICANTE.pdf";
const SCHEDULE_URL =
  "https://www.stadioclubdeportivo.com/s/HORARIO-STDIO-CROSS-TRAINING-BOX-ALICANTE-CABO-HUERTAS-ACTSEPT26.pdf";
const BOX_URL = "https://www.stadioclubdeportivo.com/box-cross-training-alicante";

function openExternal(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

export function CrossTrainingPage() {
  return (
    <div className="space-y-5">
      <BackButton />

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stadio-red to-red-900">
        <img
          src={BOX_IMAGE}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
        <div className="relative p-6 sm:p-8">
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral">Mayores de 18 años</Badge>
            <Badge variant="neutral">Cabo Huertas · Alicante</Badge>
          </div>
          <h1 className="mt-2 flex items-center gap-2 text-3xl font-extrabold text-white">
            <Dumbbell size={26} /> Stadio Cross Training
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">
            Cross Fitness, Hyrox y Calistenia en un box indoor-outdoor de más de 300 m², con
            entrenadores especializados y equipamiento de alto rendimiento.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => openExternal(FORM_URL)}>
              <Sparkles size={15} /> DÍA DE PRUEBA GRATIS
            </Button>
            <Button variant="secondary" size="sm" onClick={() => openExternal(RATES_URL)}>
              <BadgePercent size={15} /> VER TARIFAS
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {ACTIVITIES.map((activity) => (
          <Card key={activity.title} className="overflow-hidden">
            <div className="relative h-36 bg-gradient-to-br from-stadio-black to-gray-800">
              <img
                src={activity.image}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <p className="absolute bottom-3 left-3 text-lg font-extrabold text-white">
                {activity.title}
              </p>
            </div>
            <CardBody className="space-y-3">
              <p className="text-sm text-stadio-gray-dark dark:text-white/60">{activity.description}</p>
              <Button variant="secondary" size="sm" className="w-full" onClick={() => openExternal(FORM_URL)}>
                QUIERO PROBARLO <ArrowRight size={15} />
              </Button>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader
            title="TARIFAS"
            subtitle="Socio Stadio y no socio"
            action={<BadgePercent size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-3">
            <div className="grid grid-cols-[1.4fr_repeat(2,minmax(0,1fr))] gap-2 px-3 text-[10px] font-bold uppercase tracking-wide text-stadio-gray">
              <span>Modalidad</span>
              <span className="text-center">Socio</span>
              <span className="text-center">No socio</span>
            </div>
            <div className="space-y-2">
              {RATES.map((rate) => (
                <div
                  key={rate.label}
                  className="grid grid-cols-[1.4fr_repeat(2,minmax(0,1fr))] items-center gap-2 rounded-xl border border-gray-100 px-3 py-2.5 text-xs dark:border-white/10"
                >
                  <span className="font-semibold text-stadio-black dark:text-white">{rate.label}</span>
                  <span className="text-center font-bold text-stadio-gray-dark dark:text-white/60">
                    {rate.socio} €
                  </span>
                  <span className="text-center font-bold text-stadio-gray-dark dark:text-white/60">
                    {rate.noSocio} €
                  </span>
                </div>
              ))}
            </div>
            <p className="flex items-start gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
              <Info size={12} className="mt-0.5 shrink-0" />
              Consulta el PDF oficial para ver las condiciones y el detalle de clases y piscina incluidas.
            </p>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => openExternal(RATES_URL)}>
              VER TARIFAS OFICIALES <ArrowRight size={15} />
            </Button>
          </CardBody>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="HORARIO"
              action={<Clock size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <p className="text-2xl font-extrabold text-stadio-black dark:text-white">7:30 – 21:00</p>
              <p className="text-sm text-stadio-gray-dark dark:text-white/60">
                Horario de apertura del box. Consulta el PDF oficial para ver los horarios de las
                clases.
              </p>
              <Button variant="secondary" size="sm" className="w-full" onClick={() => openExternal(SCHEDULE_URL)}>
                VER HORARIOS <ArrowRight size={15} />
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="VENTAJAS PARA SOCIOS"
              action={<Users size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <p className="text-sm text-stadio-gray-dark dark:text-white/60">
                Los socios de Stadio tienen una tarifa de apertura exclusiva durante un año y
                condiciones de precios y ofertas exclusivas.
              </p>
              <Button variant="secondary" size="sm" className="w-full" onClick={() => openExternal(BOX_URL)}>
                CONSULTAR VENTAJAS <ArrowRight size={15} />
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>

      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
              <Sparkles size={20} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                ¿Quieres probar antes de decidirte?
              </p>
              <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                Disfruta de una clase gratuita de bienvenida, sin compromiso, reservando en recepción
                o mediante el formulario web.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => openExternal(FORM_URL)}>
            RESERVAR PRUEBA <ArrowRight size={15} />
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
