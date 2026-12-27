import { Link } from "react-router-dom";
import { ArrowRight, CircleDot, Dumbbell, Medal, Trophy, Users, Waves } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useClientMembership } from "../../features/membership/membershipStore";
import { SPORT_INFO, SPORTS } from "../../features/sports/sportsConfig";
import type { SportType } from "../../types";

const SPORT_ICONS: Record<SportType, typeof Trophy> = {
  padel: Trophy,
  tennis: CircleDot,
};

const CROSS_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/352615aa-9034-49db-a431-f6d9a0001e27/Clases+de+calistenia+y+cross+training+en+Alicante+para+principiantes.jpg";
const CROSS_FORM_URL =
  "https://www.stadioclubdeportivo.com/formulario-de-inscripcin-y-contacto-stadio-cross-training";
const SINCRO_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/1783102143973-FWVDQB2E8C3CR1TE4YWV/sincro-stadio-alicante-equipo-absoluto-campeonato-espana.jpg";
const SINCRO_FORM_URL =
  "https://www.stadioclubdeportivo.com/formulario-inscripcion-escuela-deportiva-de-iniciacion-a-la-natacion-artistica";

export function SportsHomePage() {
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);
  const hasSportMembership =
    membership.addons.includes("padel") || membership.addons.includes("tennis");

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Deportes</h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Clases dirigidas, Cross Training, natación artística y entrenamientos personales.
          </p>
        </div>
        {hasSportMembership && (
          <Link to="/client/sports/tournaments">
            <Button variant="secondary" size="sm">
              <Medal size={15} />TORNEOS 
            </Button>
          </Link>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {SPORTS.map((sport) => {
          const info = SPORT_INFO[sport];
          const Icon = SPORT_ICONS[sport];
          return (
            <Card key={sport} className="overflow-hidden">
              <div className="relative h-52 bg-gradient-to-br from-stadio-red to-red-900">
                <img
                  src={info.image}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover opacity-65"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <Badge variant="neutral">Adultos</Badge>
                  <h2 className="mt-2 flex items-center gap-2 text-2xl font-extrabold">
                    <Icon size={22} /> {info.name}
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-white/80">{info.shortDescription}</p>
                </div>
              </div>
              <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-stadio-gray dark:text-white/50">
                  Clases de {info.groupDuration} minutos y entrenamientos personalizados.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link to={`/client/sports/${sport}`}>
                    <Button size="sm">
                      VER CLASES <ArrowRight size={15} />
                    </Button>
                  </Link>
                  <Link to={`/client/sports/personal?sport=${sport}`}>
                    <Button variant="secondary" size="sm">
                      <Dumbbell size={15} /> ENTRENAMIENTOS
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative min-h-56 bg-gradient-to-br from-stadio-red to-red-900">
            <img
              src={CROSS_IMAGE}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <Badge variant="neutral">Mayores de 18 años</Badge>
              <h2 className="mt-2 flex items-center gap-2 text-2xl font-extrabold">
                <Dumbbell size={22} /> Stadio Cross Training
              </h2>
              <p className="mt-1 max-w-md text-sm text-white/80">
                Cross Fitness, Hyrox y Calistenia en un box indoor-outdoor.
              </p>
            </div>
          </div>
          <CardBody className="flex flex-col justify-center gap-3">
            <p className="text-sm text-stadio-gray-dark dark:text-white/60">
              Más de 300 m² dedicados al entrenamiento funcional de alta intensidad, con
              entrenadores especializados y equipamiento de alto rendimiento.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/client/sports/cross-training">
                <Button size="sm">
                  VER CROSS TRAINING <ArrowRight size={15} />
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.open(CROSS_FORM_URL, "_blank", "noopener,noreferrer")}
              >
                DÍA DE PRUEBA GRATIS
              </Button>
            </div>
          </CardBody>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr]">
          <div className="relative min-h-56 bg-gradient-to-br from-sky-700 to-blue-950">
            <img
              src={SINCRO_IMAGE}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-60"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <Badge variant="neutral">Natación artística</Badge>
              <h2 className="mt-2 flex items-center gap-2 text-2xl font-extrabold">
                <Waves size={22} /> Sincro Stadio
              </h2>
              <p className="mt-1 max-w-md text-sm text-white/80">
                Club y escuela de natación artística.
              </p>
            </div>
          </div>
          <CardBody className="flex flex-col justify-center gap-3">
            <p className="text-sm text-stadio-gray-dark dark:text-white/60">
              Escuela de iniciación, escuela de natación artística y equipo de competición. Un
              proyecto que trabaja esfuerzo, igualdad y trabajo en equipo desde las categorías más
              pequeñas.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to="/client/sports/sincro">
                <Button size="sm">
                  VER SINCRO STADIO <ArrowRight size={15} />
                </Button>
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.open(SINCRO_FORM_URL, "_blank", "noopener,noreferrer")}
              >
                INSCRIPCIÓN ESCUELA
              </Button>
            </div>
          </CardBody>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-stadio-black to-gray-800 p-6 dark:from-red-950/60 dark:to-stadio-black">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-white">
                <Users size={21} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white/50">
                  Entrenamientos personales
                </p>
                <h2 className="mt-1 text-lg font-extrabold text-white">Pádel y tenis, a tu ritmo</h2>
                <p className="mt-1 max-w-xl text-sm text-white/60">
                  Sesiones de 60 minutos para 1, 2 o 3 personas, con bonos de 4 y 8 sesiones.
                </p>
              </div>
            </div>
            <Link to="/client/sports/personal">
              <Button variant="secondary" size="sm">
                VER TARIFAS Y HORARIOS <ArrowRight size={15} />
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
