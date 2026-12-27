import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BadgePercent,
  CircleDot,
  Dumbbell,
  GraduationCap,
  Sparkles,
  Trophy,
  Users,
  Waves,
} from "lucide-react";
import { toLocalDateKey } from "../../utils/date";

export type PromotionCategory = string;

export type PromotionAction = "signup" | "reserve" | "conditions" | "info";

/** Estado calculado a partir de las fechas (no se almacena). */
export type PromotionStatus = "upcoming" | "active" | "ending" | "ended";

/** Estado administrativo de publicación. */
export type PromotionAdminStatus = "draft" | "scheduled" | "active" | "finished" | "disabled";

export const ADMIN_STATUS_LABEL: Record<PromotionAdminStatus, string> = {
  draft: "Borrador",
  scheduled: "Programada",
  active: "Activa",
  finished: "Finalizada",
  disabled: "Desactivada",
};

export interface Promotion {
  id: string;
  category: PromotionCategory;
  title: string;
  shortDescription: string;
  description: string;
  icon: LucideIcon;
  /** Imagen real de la web del club. Si falta, se usa el degradado. */
  image?: string;
  /** Clases de gradiente usadas como respaldo visual. */
  visual: string;
  /** Fecha de inicio, solo cuando la promoción tiene una fecha real. */
  startDate?: string;
  endDate?: string;
  /** Texto de vigencia cuando no hay fechas concretas. */
  dateLabel?: string;
  featured?: boolean;
  action: PromotionAction;
  actionLabel: string;
  /** Enlace real de la promoción o de la actividad. */
  href?: string;
  /** true para abrir en una pestaña nueva (web del club). */
  external?: boolean;
  /** Importe y descuento solo si están definidos. */
  price?: string;
  discount?: string;
  audience?: string;
  conditions?: string[];
  /** Plazas, solo cuando el dato existe. */
  seats?: number;
  /** Preparado para futuras notificaciones push (no se envían todavía). */
  notify: {
    canNotify: boolean;
    text?: string;
    publishAt?: string;
  };
  /** Estado administrativo persistido. */
  adminStatus?: PromotionAdminStatus;
  /** Visibilidad administrativa, independiente de las fechas. */
  visible?: boolean;
  /** Posición manual en el listado. */
  position?: number;
  /** Etiqueta informativa visible para el cliente. */
  badgeLabel?: string;
  /** Información adicional de la ficha. */
  complementaryInfo?: string;
  importantDates?: string;
  contact?: string;
  registration?: string;
}

export const CATEGORY_LABEL: Record<string, string> = {
  offer: "Ofertas",
  school: "Escuelas",
  league: "Ligas y competiciones",
  service: "Actividades y servicios",
};

export const ACTION_LABEL: Record<PromotionAction, string> = {
  signup: "Inscribirme",
  reserve: "Reservar",
  conditions: "Consultar condiciones",
  info: "Más información",
};

export const STATUS_LABEL: Record<PromotionStatus, { label: string; variant: "success" | "warning" | "info" | "neutral" }> = {
  upcoming: { label: "Próximamente", variant: "info" },
  active: { label: "Activa", variant: "success" },
  ending: { label: "Últimos días", variant: "warning" },
  ended: { label: "Finalizada", variant: "neutral" },
};

/** Fecha de referencia: se calcula al cargar la aplicación. */
export const TODAY = toLocalDateKey(new Date());

/** Días a partir de los cuales una promoción activa se considera "últimos días". */
const ENDING_SOON_DAYS = 7;

const DAY = 24 * 3600 * 1000;

function diffDays(from: string, to: string): number {
  return Math.round((new Date(`${to}T12:00:00`).getTime() - new Date(`${from}T12:00:00`).getTime()) / DAY);
}

export function promotionStatus(p: Promotion, today = TODAY): PromotionStatus {
  if (p.startDate && p.startDate > today) return "upcoming";
  if (p.endDate && p.endDate < today) return "ended";
  if (p.endDate && diffDays(today, p.endDate) <= ENDING_SOON_DAYS) return "ending";
  return "active";
}

export function isVisible(p: Promotion, today = TODAY): boolean {
  return isPromotionPublished(p, today);
}

export function promotionStatusLabel(status: PromotionStatus): { label: string; variant: "success" | "warning" | "info" | "neutral" } {
  return STATUS_LABEL[status];
}

/** Estado administrativo efectivo: combina estado guardado, visibilidad y fechas. */
export function promotionAdminStatus(p: Promotion, today = TODAY): PromotionAdminStatus {
  if (p.visible === false || p.adminStatus === "disabled") return "disabled";
  if (p.adminStatus === "draft") return "draft";
  if (p.adminStatus === "finished") return "finished";
  if (!p.adminStatus || p.adminStatus === "active" || p.adminStatus === "scheduled") {
    if (p.startDate && p.startDate > today) return "scheduled";
    if (p.endDate && p.endDate < today) return "finished";
    return "active";
  }
  return p.adminStatus;
}

/** Una publicación es visible para clientes si está publicada y activa/finalizada. */
export function isPromotionPublished(p: Promotion, today = TODAY): boolean {
  const status = promotionAdminStatus(p, today);
  return status === "active" || status === "finished";
}

/** Texto del periodo de vigencia. */
export function periodLabel(p: Promotion): string | undefined {
  if (p.dateLabel) return p.dateLabel;

  const fmt = (iso: string) => {
    const [, m, d] = iso.split("-").map(Number);
    const months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
    return `${d} ${months[m - 1]}`;
  };

  if (p.startDate && p.endDate) return `${fmt(p.startDate)} – ${fmt(p.endDate)}`;
  if (p.startDate) return `Desde el ${fmt(p.startDate)}`;
  if (p.endDate) return `Hasta el ${fmt(p.endDate)}`;
  return "Disponible";
}

export type PromotionFilter = "all" | PromotionCategory;
export type PromotionSort = "position" | "recent" | "ending";

export const PROMOTION_FILTERS: { id: PromotionFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "offer", label: "Ofertas" },
  { id: "school", label: "Escuelas" },
  { id: "league", label: "Ligas y competiciones" },
  { id: "service", label: "Actividades y servicios" },
];

/**
 * Promociones y actividades reales publicadas por Stadio.
 *
 * Fuentes principales: portada, Cross Training, entrenamientos grupales,
 * pádel, tenis, campus, liga de pádel y Technogym Checkup.
 */
export const PROMOTIONS: Promotion[] = [
  {
    id: "cross-training-prueba-gratis",
    category: "offer",
    title: "Día de prueba gratis en Stadio Cross Training",
    shortDescription: "Prueba una clase de bienvenida sin compromiso en el box de Cabo Huertas.",
    description:
      "Stadio Cross Training abre sus puertas con una clase gratuita de bienvenida. Podrás conocer el box, probar una sesión de Cross Fitness, Hyrox o Calistenia y hablar con el equipo técnico antes de decidirte. Una primera experiencia sin compromiso para mayores de 18 años.",
    icon: Sparkles,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/352615aa-9034-49db-a431-f6d9a0001e27/Clases+de+calistenia+y+cross+training+en+Alicante+para+principiantes.jpg",
    visual: "from-stadio-red to-red-900",
    dateLabel: "Promoción vigente",
    featured: true,
    action: "signup",
    actionLabel: "Solicitar prueba gratis",
    href: "https://www.stadioclubdeportivo.com/formulario-de-inscripcin-y-contacto-stadio-cross-training",
    external: true,
    price: "Gratis",
    audience: "Mayores de 18 años",
    conditions: [
      "Clase gratuita de bienvenida, sin compromiso.",
      "Plaza sujeta a disponibilidad.",
      "Reserva en recepción o mediante el formulario web.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "entrenamientos-personales-grupales",
    category: "offer",
    title: "Promoción de entrenamientos personales grupales",
    shortDescription: "Grupos reducidos de 3 a 8 personas, 50 minutos, 1-3 días por semana.",
    description:
      "Entrenamiento de fuerza en grupos reducidos con atención personalizada. Las sesiones duran 50 minutos y se adaptan a tu condición física, disponibilidad y objetivos. No es necesario ser socio de Stadio y los grupos de cuatro o más personas pueden solicitar un horario propio.",
    icon: Users,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/ba5b2aa8-5b1b-4742-aa72-f46a153c86f3/sala+skilX+stadio+alicante+.jpg",
    visual: "from-amber-600 to-orange-700",
    startDate: "2026-08-01",
    dateLabel: "Inscripciones abiertas",
    action: "info",
    actionLabel: "Ver horarios y tarifas",
    href: "https://www.stadioclubdeportivo.com/entrenamientos-personales-grupales-club-deportivo-stadio-alicante",
    external: true,
    price: "Desde 40 €/mes (socio) · 55 €/mes (no socio)",
    audience: "Adultos, socios y no socios",
    conditions: [
      "Grupos de 3 a 8 personas.",
      "Sesiones de 50 minutos.",
      "1, 2 o 3 días por semana.",
      "Posibilidad de horario propio para grupos de 4 o más personas.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "cross-training-socios",
    category: "offer",
    title: "Ventajas para socios en Cross Training",
    shortDescription: "Tarifa de apertura exclusiva y condiciones especiales para socios de Stadio.",
    description:
      "Los socios de Stadio disponen de una tarifa de apertura exclusiva durante un año y condiciones de precios y ofertas exclusivas en Stadio Cross Training. Las condiciones completas se consultan en recepción o en la página del box.",
    icon: BadgePercent,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/154cdf4d-8d01-4be2-9e0c-3e37d8eaeb33/Stadio+Cross+Training+centro+de+crossfit%2C+hyrox+y+calistenia+en+alicante+cabo+huertas+sanjuan.jpg",
    visual: "from-stadio-black to-gray-700",
    dateLabel: "Ventaja para socios",
    action: "conditions",
    actionLabel: "Consultar ventajas",
    href: "https://www.stadioclubdeportivo.com/box-cross-training-alicante",
    external: true,
    audience: "Socios de Stadio",
    conditions: [
      "Tarifa de apertura exclusiva durante un año.",
      "Condiciones de precios y ofertas exclusivas.",
      "Consultar en recepción.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "escuela-adultos-padel",
    category: "school",
    title: "Escuela de adultos ST Pádel",
    shortDescription: "Clases de 50 minutos, 100% prácticas y sin límite de participación.",
    description:
      "La escuela de adultos de pádel de Stadio trabaja técnica, estrategia y juego real. Las clases son de 50 minutos, totalmente prácticas y sin límite de participación: reserva desde la app, entrena y vuelve a reservar cuando quieras durante la temporada.",
    icon: Trophy,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/98b890e7-880a-401e-9add-65f51ccd2b28/Clases+y+escuela+de+pa%CC%81del+en+alicante+para+adultos+en+cabo+huertas.jpg",
    visual: "from-emerald-600 to-teal-800",
    dateLabel: "Plazas disponibles",
    action: "reserve",
    actionLabel: "Ver clases",
    href: "/client/sports/padel",
    external: false,
    price: "Consultar en recepción",
    audience: "Adultos, todos los niveles",
    conditions: [
      "Clases de 50 minutos.",
      "Sin límite de participación.",
      "Reserva desde la app.",
      "Ligas y torneos durante la temporada.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "escuela-adultos-tenis",
    category: "school",
    title: "Escuela de adultos Tenis",
    shortDescription: "Clases de 60 minutos, lunes a viernes a las 19:00 y 20:00.",
    description:
      "Clases y entrenamientos de tenis para adultos con un enfoque práctico. Las sesiones duran 60 minutos y trabajan técnica, táctica y ejercicios enfocados al partido, con ligas y torneos durante la temporada.",
    icon: CircleDot,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/3365157a-157c-433a-9ea3-a5cecdb0d911/Clasesz+de+tenis%2C+escuelas%2C+tenis+para+nin%CC%83os+y+tenis+para+adultos+en+alciante%2C+cabo+huertas%2C+stadio.jpg",
    visual: "from-sky-600 to-blue-800",
    dateLabel: "Temporada 26-27",
    action: "reserve",
    actionLabel: "Ver clases",
    href: "/client/sports/tennis",
    external: false,
    price: "Desde 45 €/mes (socio) · 50 €/mes (no socio)",
    audience: "Adultos",
    conditions: [
      "Clases de 60 minutos.",
      "Lunes a viernes a las 19:00 y 20:00.",
      "Socio: 45 €/1 día, 75 €/2 días.",
      "No socio: 50 €/1 día, 80 €/2 días.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "campus-stadio",
    category: "school",
    title: "Campus Stadio",
    shortDescription: "Campus deportivos de verano, Semana Santa y stage de pádel y tenis.",
    description:
      "Stadio organiza campus infantiles durante las vacaciones de verano y Semana Santa, además de un stage de pádel y tenis. Los participantes realizan actividades deportivas y educativas con monitores especializados, con opción de comedor y diferentes horarios según el campus.",
    icon: GraduationCap,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/0dcafa13-3858-487f-ac68-5ee0a3427c3a/campus+de+verano+para+nin%CC%83os+en+alicante+cabo+huertas.jpg",
    visual: "from-violet-600 to-purple-800",
    dateLabel: "Información y próximas convocatorias",
    action: "info",
    actionLabel: "Ver campus",
    href: "https://www.stadioclubdeportivo.com/campus-infantiles-stadio-alicante",
    external: true,
    price: "Consultar",
    audience: "Familias",
    conditions: [
      "Campus de verano multideporte.",
      "Campus de natación artística.",
      "Campus de Semana Santa.",
      "Stage de pádel y tenis.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "sincro-stadio",
    category: "school",
    title: "Sincro Stadio · Natación artística",
    shortDescription: "Club y escuela de natación artística en Alicante.",
    description:
      "Sincro Stadio reúne la escuela deportiva de iniciación, la escuela de natación artística y el club de competición. Un proyecto que trabaja esfuerzo, igualdad, compromiso y trabajo en equipo desde las categorías más pequeñas.",
    icon: Waves,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/1783102143973-FWVDQB2E8C3CR1TE4YWV/sincro-stadio-alicante-equipo-absoluto-campeonato-espana.jpg",
    visual: "from-sky-700 to-blue-950",
    dateLabel: "Información y plazas",
    action: "info",
    actionLabel: "Ver Sincro Stadio",
    href: "/client/sports/sincro",
    external: false,
    price: "Consultar",
    audience: "Niñas, niños y club de competición",
    conditions: [
      "Escuela deportiva de iniciación.",
      "Escuela de natación artística.",
      "Club de competición.",
      "Campus y actividades del club.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "liga-padel-26-27",
    category: "league",
    title: "Liga Stadio Pádel 26-27",
    shortDescription: "Inscripciones abiertas para la liga de pádel de la temporada 26-27.",
    description:
      "La Liga Stadio Pádel 26-27 está diseñada para jugadores de todos los niveles. Los partidos se organizan por grupos y se disputan al mejor de 3 sets. La inscripción se realiza por parejas y la organización publica categorías, grupos y clasificaciones.",
    icon: Trophy,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/458689db-948d-44a5-9f23-5076a5fabfda/Liga+de+pa%CC%81del+stadio.jpg",
    visual: "from-stadio-red to-red-900",
    startDate: "2026-10-30",
    endDate: "2026-11-18",
    dateLabel: "Inscripciones abiertas hasta el 18 nov",
    action: "signup",
    actionLabel: "Inscribirme",
    href: "https://www.stadioclubdeportivo.com/liga-padel-stadio-alicante",
    external: true,
    price: "25 € socios · 29 € no socios",
    audience: "Jugadores de pádel de todos los niveles",
    conditions: [
      "Inicio de la liga: 20 de noviembre.",
      "Fase final: 12, 13 y 14 de marzo.",
      "Cierre de inscripción: 18 de noviembre.",
      "Partidos al mejor de 3 sets.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "technogym-checkup",
    category: "service",
    title: "Technogym Checkup: mide tu edad biológica",
    shortDescription: "Valoración de composición corporal y edad biológica con tecnología Technogym.",
    description:
      "Technogym Checkup permite medir tu edad biológica y conocer tu composición corporal con una valoración tecnológica. Un servicio para establecer una base realista y hacer seguimiento de tu evolución dentro del club.",
    icon: Activity,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/a20f2c59-00d7-4181-9788-ff5017b0a91c/Do%CC%81nde+puedo+hacer+un+test+de+edad+metabo%CC%81lica+en+Alicante.jpg",
    visual: "from-cyan-600 to-blue-800",
    dateLabel: "Servicio disponible",
    action: "info",
    actionLabel: "Más información",
    href: "https://www.stadioclubdeportivo.com/sala-technogym-checkup-alicante-cabo-huertas",
    external: true,
    audience: "Socios y no socios",
    conditions: ["Consulta disponibilidad y precio en recepción."],
    notify: { canNotify: false },
  },
  {
    id: "stadio-cross-training",
    category: "service",
    title: "Stadio Cross Training",
    shortDescription: "Cross Fitness, Hyrox y Calistenia en un box indoor-outdoor en Cabo Huertas.",
    description:
      "El box de Stadio Cross Training cuenta con más de 300 m² dedicados al entrenamiento funcional de alta intensidad, con zona indoor-outdoor y equipamiento para Cross Fitness, Hyrox y Calistenia. Las sesiones están guiadas por entrenadores especializados.",
    icon: Dumbbell,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/471e347d-c9a7-4350-8502-ae0ba4727edb/Box+de+crossfit+en+Alicante-Cabo+Huertas+Stadio+Cross+training.jpg",
    visual: "from-rose-600 to-red-900",
    dateLabel: "Disponible",
    action: "info",
    actionLabel: "Descubrir el box",
    href: "https://www.stadioclubdeportivo.com/box-cross-training-alicante",
    external: true,
    audience: "Mayores de 18 años",
    conditions: [
      "Entrenamientos de alta intensidad.",
      "Zona indoor-outdoor.",
      "Horario de 7:30 a 21:00.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "entrenamientos-personales",
    category: "service",
    title: "Entrenamientos personales",
    shortDescription: "Sesiones individuales, en pareja o trío con entrenador.",
    description:
      "Entrenamientos personalizados de fitness, natación o pádel con un plan adaptado a tus objetivos. Los entrenadores guían cada ejercicio, miden tus avances y ajustan la carga de trabajo. Disponibles en modalidad individual, pareja o trío.",
    icon: Dumbbell,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/ac3d4103-1171-4a9d-9ad0-eb00c297a0b4/Entrenadores+personales+recomendados+en+Cabo+Huertas+Alicante.jpg",
    visual: "from-stadio-red to-red-800",
    dateLabel: "Disponible",
    action: "reserve",
    actionLabel: "Ver tarifas",
    href: "/client/sports/personal",
    external: false,
    price: "Desde 35 €/sesión",
    audience: "Adultos",
    conditions: [
      "Sesiones de 60 minutos.",
      "Individual, pareja o trío.",
      "Bonos de 4 y 8 sesiones.",
      "Tarifas de lunes a viernes; fines de semana consultar en recepción.",
    ],
    notify: { canNotify: false },
  },
  {
    id: "clases-colectivas",
    category: "service",
    title: "Clases colectivas",
    shortDescription: "Zumba, Yoga, Jiu-Jitsu, Body Balance y SkillX by Technogym.",
    description:
      "Stadio ofrece clases colectivas para todos los niveles y objetivos: Zumba, Yoga, Jiu-Jitsu, Body Balance Les Mills y la zona SkillX by Technogym. Consulta horarios y niveles en la web del club.",
    icon: Users,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/27e3888b-598a-4953-ba3b-bb452277d66a/clases+colectivas+grupales+de+cardio+y+fuerza+en+alicante.jpg",
    visual: "from-violet-600 to-purple-800",
    dateLabel: "Disponible",
    action: "info",
    actionLabel: "Ver actividades",
    href: "https://www.stadioclubdeportivo.com/clases-dirigidas-stadio-alicante",
    external: true,
    audience: "Adultos",
    conditions: ["Consulta horarios y niveles en la web del club."],
    notify: { canNotify: false },
  },
  {
    id: "actividades-infantiles",
    category: "service",
    title: "Actividades infantiles",
    shortDescription: "Pádel y tenis, natación, Sincro Stadio, Junior Club, campus y cursos municipales.",
    description:
      "Stadio es especialista en deportes infantiles. La página de actividades infantiles reúne las opciones de pádel y tenis, natación, Sincro Stadio, Junior Club, campus y cursos municipales, con equipos profesionales y actividades adaptadas a cada edad.",
    icon: GraduationCap,
    image:
      "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/3f10fce3-057e-4b8b-adf8-40acc6877996/deportes.+actividades+y+juegos+extraescolares+infantiles+en+alicante+.jpg",
    visual: "from-teal-600 to-emerald-800",
    dateLabel: "Información disponible",
    action: "info",
    actionLabel: "Ver actividades",
    href: "https://www.stadioclubdeportivo.com/actividades-infantiles-club-deportivo-stadio-alicante",
    external: true,
    price: "Consultar",
    audience: "Familias",
    conditions: [
      "Pádel y tenis infantil.",
      "Natación y Sincro Stadio.",
      "Junior Club.",
      "Campus y cursos municipales.",
    ],
    notify: { canNotify: false },
  },
];

/** Aplica búsqueda + categoría + ordenación (los tres combinables). */
export function filterPromotions(
  list: Promotion[],
  { query, filter, sort, today = TODAY }: { query: string; filter: PromotionFilter; sort: PromotionSort; today?: string }
): Promotion[] {
  const q = query.trim().toLowerCase();
  return list
    .filter((p) => filter === "all" || p.category === filter)
    .filter((p) => !q || `${p.title} ${p.shortDescription} ${p.description}`.toLowerCase().includes(q))
    .sort((a, b) => {
      if (sort === "ending") {
        // Primero las activas/últimos días, por fecha de fin más próxima; después próximas; al final, finalizadas.
        const rank = (p: Promotion) => {
          const s = promotionStatus(p, today);
          return s === "ending" ? 0 : s === "active" ? 1 : s === "upcoming" ? 2 : 3;
        };
        const r = rank(a) - rank(b);
        if (r !== 0) return r;
        return (a.endDate ?? "9999-12-31").localeCompare(b.endDate ?? "9999-12-31");
      }
      if (sort === "position") {
        return (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER);
      }
      // Más recientes: por fecha de inicio descendente.
      return (b.startDate ?? "").localeCompare(a.startDate ?? "");
    });
}
