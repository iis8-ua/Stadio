import {
  ArrowRight,
  Camera,
  GraduationCap,
  HeartHandshake,
  Info,
  Trophy,
  Users,
  Waves,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";

const HERO_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/1783102143973-FWVDQB2E8C3CR1TE4YWV/sincro-stadio-alicante-equipo-absoluto-campeonato-espana.jpg";

const CLUB_URL = "https://www.stadioclubdeportivo.com/club-sincro-stadio-alicante";
const SCHOOL_FORM_URL =
  "https://www.stadioclubdeportivo.com/formulario-inscripcion-escuela-deportiva-de-iniciacion-a-la-natacion-artistica";
const SCHOOL_URL = "https://www.stadioclubdeportivo.com/escuela-de-natacion-artstica-alicante";
const CAMPUS_URL = "https://www.stadioclubdeportivo.com/campus-de-natacion-sincronizada-stadio-alicante";
const GALLERY_URL = "https://www.stadioclubdeportivo.com/galeria-competicion-club-sincro-stadio-alicante";
const SPONSOR_URL = "https://www.stadioclubdeportivo.com/patrocinio-natacion-artistica-alicante-club-sincro-stadio";
const NEWS_URL =
  "https://www.stadioclubdeportivo.com/noticias-deportivas-stadio-alicante/sincro-stadio-alicante-campeonato-espana-invierno-natacion-artistica";

const ACTIVITIES = [
  {
    title: "Escuela deportiva de iniciación",
    description:
      "Actividad subvencionada por la concejalía de deportes de Alicante para niños y niñas de 2020-2015. La inscripción se realiza por orden de entrada de la solicitud.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/841ae488-ac46-4104-94fb-9f959e36d4ab/Escuelas+de+natacio%CC%81n+arti%CC%81stica+para+principiantes+en+Alicante.JPG",
    href: SCHOOL_FORM_URL,
    action: "INSCRIPCIÓN",
    icon: GraduationCap,
  },
  {
    title: "Club Sincro Stadio",
    description:
      "Pioneros en la Comunidad Valenciana. Un club orientado a nadadoras y nadadores que quieran competir en natación artística.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/a5f294e0-936c-4b49-8d05-f3b9fddc3dc5/17062023-DSC_9374-Mejorado-NR.jpg",
    href: CLUB_URL,
    action: "DESCUBRIR EL CLUB",
    icon: Trophy,
  },
  {
    title: "Escuela de natación artística",
    description:
      "Para niños y niñas de 6 a 8 años, con trabajo de natación, expresión artística y forma física. Consulta disponibilidad y horarios.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/50565743-6928-41fe-8569-7a7db959c46f/Escuela+de+natacio%CC%81n+arti%CC%81stica+para+nin%CC%83os+en+alicante.jpg",
    href: SCHOOL_URL,
    action: "VER INFORMACIÓN",
    icon: Waves,
  },
  {
    title: "Campus de natación artística",
    description:
      "Dirigido a niños y niñas que quieren iniciarse en la natación artística o perfeccionar sus habilidades durante el verano.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/9143a17d-e6d1-4355-90ae-d3e79bb352db/Campus+de+natacio%CC%81n+sincronizada+en+alicante.jpg",
    href: CAMPUS_URL,
    action: "VER CAMPUS",
    icon: Users,
  },
  {
    title: "Galería Sincro Stadio",
    description:
      "Imágenes del club, de los entrenamientos y de las competiciones de natación artística.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/620e33f0-0fb0-4371-a016-6f81eda9faf9/Actividades+lu%CC%81dicas+campus+natacio%CC%81n+sincronizada+alicante.jpeg",
    href: GALLERY_URL,
    action: "VER GALERÍA",
    icon: Camera,
  },
  {
    title: "Patrocina a Sincro Stadio",
    description:
      "Apoya el talento local y da visibilidad a tu marca en un proyecto deportivo en pleno crecimiento.",
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/7236bfa5-4478-4248-95dc-00d92eb51a87/Conviertete+en+patrocinador+de+un+club+de+nataci%C2%B4c%CC%A7on+sincronizada+en+alicante.jpg",
    href: SPONSOR_URL,
    action: "CÓMO PATROCINAR",
    icon: HeartHandshake,
  },
];

function openExternal(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

export function SincroStadioPage() {
  return (
    <div className="space-y-5">
      <BackButton />

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-sky-700 to-blue-950">
        <img
          src={HERO_IMAGE}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
        <div className="relative p-6 sm:p-8">
          <div className="flex flex-wrap gap-2">
            <Badge variant="neutral">Natación artística</Badge>
            <Badge variant="neutral">Club y escuela</Badge>
          </div>
          <h1 className="mt-2 flex items-center gap-2 text-3xl font-extrabold text-white">
            <Waves size={26} /> Sincro Stadio
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">
            Somos el club de natación artística de Stadio en Alicante. Deporte, esfuerzo, igualdad,
            compromiso y trabajo en equipo desde las categorías más pequeñas.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => openExternal(CLUB_URL)}>
              <Trophy size={15} /> DESCUBRIR EL CLUB
            </Button>
            <Button variant="secondary" size="sm" onClick={() => openExternal(SCHOOL_FORM_URL)}>
              <GraduationCap size={15} /> INSCRIPCIÓN ESCUELA
            </Button>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader
          title="SOBRE SINCRO STADIO"
          subtitle="Club y escuela de natación artística en Alicante"
          action={<Waves size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          <p className="text-sm text-stadio-gray-dark dark:text-white/60">
            Sincro Stadio cree en el deporte como motor de crecimiento personal. El club trabaja el
            esfuerzo, la igualdad, el compromiso y el trabajo en equipo, y cuenta con escuela de
            iniciación, escuela de natación artística y equipo de competición.
          </p>
          <p className="flex items-start gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
            <Info size={12} className="mt-0.5 shrink-0" />
            Consulta plazas, horarios y tarifas actualizadas en la web oficial del club.
          </p>
        </CardBody>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ACTIVITIES.map((activity) => {
          const Icon = activity.icon;
          return (
            <Card key={activity.title} className="overflow-hidden">
              <div className="relative h-36 bg-gradient-to-br from-sky-700 to-blue-950">
                <img
                  src={activity.image}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                <p className="absolute bottom-3 left-3 flex items-center gap-1.5 text-base font-extrabold text-white">
                  <Icon size={16} /> {activity.title}
                </p>
              </div>
              <CardBody className="space-y-3">
                <p className="text-sm text-stadio-gray-dark dark:text-white/60">
                  {activity.description}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-full"
                  onClick={() => openExternal(activity.href)}
                >
                  {activity.action} <ArrowRight size={15} />
                </Button>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
              <Trophy size={20} />
            </span>
            <div>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                Un club con resultados nacionales
              </p>
              <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                Sincro Stadio ha conseguido títulos nacionales en figuras infantiles y alevín, además
                de un subcampeonato de España por clubes.
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => openExternal(NEWS_URL)}>
            VER NOTICIA <ArrowRight size={15} />
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
