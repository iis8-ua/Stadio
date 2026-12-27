import type {
  SportClassTemplate,
  SportType,
  SportsModality,
  SportsTrainer,
} from "../../types";
import { getSportsMonitors } from "../../data/employees";

export type ParticipantCount = 1 | 2 | 3;

export interface PersonalTrainingRateTable {
  single: Record<ParticipantCount, number>;
  bonus4: {
    before17: Record<ParticipantCount, number>;
    after17: Record<ParticipantCount, number>;
  };
  bonus8?: {
    before17: Record<ParticipantCount, number>;
    after17: Record<ParticipantCount, number>;
  };
}

export interface SportInfo {
  type: SportType;
  name: string;
  shortDescription: string;
  description: string;
  image: string;
  groupDuration: number;
}

const PADEL_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/d7a899ee-e850-4b6a-bff9-a29bcc46a186/Escuela+de+pa%CC%81del+para+adultos+en+Alicante%2C+cabo+huertas.jpg";
const TENNIS_IMAGE =
  "https://images.squarespace-cdn.com/content/v1/67e1e2e2700d717f7fd59022/2357a340-a782-44ac-bf8c-6eb9f017e9b1/pista+1.jpg";

export const SPORT_INFO: Record<SportType, SportInfo> = {
  padel: {
    type: "padel",
    name: "Pádel",
    shortDescription: "Clases dirigidas para adultos y entrenamientos personalizados.",
    description:
      "Clases de pádel para adultos de 50 minutos, 100% prácticas y con plazas limitadas. Reserva cada sesión desde la app.",
    image: PADEL_IMAGE,
    groupDuration: 50,
  },
  tennis: {
    type: "tennis",
    name: "Tenis",
    shortDescription: "Escuela de adultos y entrenamientos personalizados.",
    description:
      "Clases de tenis para adultos de 60 minutos, con trabajo técnico, táctico y ejercicios enfocados al partido.",
    image: TENNIS_IMAGE,
    groupDuration: 60,
  },
};

export const SPORTS: SportType[] = ["padel", "tennis"];

export const DAY_LABELS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(":").map(Number);
  const total = hours * 60 + mins + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

interface PadelSlot {
  category: string;
  level: string;
  day: number;
  start: string;
  court: string;
}

/**
 * Horario de clases de pádel para adultos.
 * Fuente: PDF oficial «Horario clases de pádel» del club.
 * La duración de 50 minutos y la ausencia de límite de plazas proceden de la
 * información oficial de la escuela de adultos de pádel.
 */
const PADEL_SLOTS: PadelSlot[] = [
  // Femenino · Iniciación
  { category: "Femenino", level: "Iniciación", day: 0, start: "08:00", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 0, start: "14:30", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 0, start: "18:00", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 1, start: "08:50", court: "Pista 5" },
  { category: "Femenino", level: "Iniciación", day: 1, start: "20:30", court: "Pista 5" },
  { category: "Femenino", level: "Iniciación", day: 2, start: "09:40", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 2, start: "19:40", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 3, start: "10:30", court: "Pista 5" },
  { category: "Femenino", level: "Iniciación", day: 3, start: "18:00", court: "Pista 5" },
  { category: "Femenino", level: "Iniciación", day: 4, start: "08:00", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 4, start: "18:00", court: "Pista 3" },
  { category: "Femenino", level: "Iniciación", day: 5, start: "10:40", court: "Pista 6" },

  // Femenino · Medio
  { category: "Femenino", level: "Intermedio", day: 0, start: "08:50", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 0, start: "10:30", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 0, start: "18:50", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 0, start: "19:40", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 1, start: "08:00", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 1, start: "09:40", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 1, start: "15:20", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 1, start: "17:10", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 1, start: "18:00", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 1, start: "18:50", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 2, start: "08:50", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 2, start: "10:30", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 2, start: "17:10", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 2, start: "18:00", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 2, start: "20:30", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 3, start: "08:00", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 3, start: "09:00", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 3, start: "14:30", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 3, start: "17:10", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 3, start: "18:50", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 3, start: "19:40", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio", day: 4, start: "08:50", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 4, start: "10:30", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 4, start: "17:10", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 4, start: "18:50", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio", day: 5, start: "09:00", court: "Pista 5" },

  // Femenino · Avanzado
  { category: "Femenino", level: "Intermedio avanzado", day: 0, start: "09:40", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio avanzado", day: 0, start: "20:30", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio avanzado", day: 1, start: "10:30", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio avanzado", day: 1, start: "19:40", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio avanzado", day: 2, start: "08:00", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio avanzado", day: 2, start: "18:50", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio avanzado", day: 3, start: "08:50", court: "Pista 6" },
  { category: "Femenino", level: "Intermedio avanzado", day: 3, start: "20:30", court: "Pista 5" },
  { category: "Femenino", level: "Intermedio avanzado", day: 4, start: "09:40", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio avanzado", day: 4, start: "19:40", court: "Pista 3" },
  { category: "Femenino", level: "Intermedio avanzado", day: 5, start: "09:50", court: "Pista 5" },

  // Masculino · Iniciación
  { category: "Masculino", level: "Iniciación", day: 0, start: "08:50", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 0, start: "15:20", court: "Pista 3" },
  { category: "Masculino", level: "Iniciación", day: 0, start: "18:50", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 1, start: "09:40", court: "Pista 3" },
  { category: "Masculino", level: "Iniciación", day: 1, start: "21:20", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 2, start: "10:30", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 2, start: "18:00", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 3, start: "08:00", court: "Pista 3" },
  { category: "Masculino", level: "Iniciación", day: 3, start: "19:40", court: "Pista 3" },
  { category: "Masculino", level: "Iniciación", day: 4, start: "08:50", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 4, start: "19:40", court: "Pista 5" },
  { category: "Masculino", level: "Iniciación", day: 5, start: "10:40", court: "Pista 3" },

  // Masculino · Medio
  { category: "Masculino", level: "Intermedio", day: 0, start: "09:40", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 0, start: "10:30", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 0, start: "17:10", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 0, start: "17:10", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 0, start: "18:00", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 0, start: "21:20", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 1, start: "08:00", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 1, start: "10:30", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 1, start: "15:20", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 1, start: "17:10", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 1, start: "18:00", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 1, start: "19:40", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 2, start: "08:00", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 2, start: "08:50", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 2, start: "17:10", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 2, start: "18:50", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 2, start: "19:40", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 2, start: "20:30", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 3, start: "08:50", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 3, start: "09:40", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 3, start: "14:30", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 3, start: "17:10", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 3, start: "18:50", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio", day: 3, start: "21:20", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 4, start: "09:40", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 4, start: "10:30", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 4, start: "17:10", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 4, start: "18:00", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio", day: 5, start: "09:00", court: "Pista 3" },

  // Masculino · Avanzado
  { category: "Masculino", level: "Intermedio avanzado", day: 0, start: "08:00", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 0, start: "19:40", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 1, start: "08:50", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio avanzado", day: 1, start: "18:50", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio avanzado", day: 2, start: "09:40", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 2, start: "17:10", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 2, start: "21:20", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 3, start: "10:30", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio avanzado", day: 3, start: "18:00", court: "Pista 3" },
  { category: "Masculino", level: "Intermedio avanzado", day: 4, start: "08:00", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 4, start: "18:50", court: "Pista 5" },
  { category: "Masculino", level: "Intermedio avanzado", day: 5, start: "09:50", court: "Pista 3" },
];

const PADEL_MONITORS = getSportsMonitors("padel");
const TENNIS_MONITORS = getSportsMonitors("tennis");

export const PADEL_CLASS_TEMPLATES: SportClassTemplate[] = PADEL_SLOTS.map((slot, index) => ({
  id: `padel-${slug(slot.category)}-${slug(slot.level)}-${slot.day}-${slot.start.replace(":", "")}-${index}`,
  sport: "padel",
  category: slot.category,
  level: slot.level,
  day: slot.day,
  start: slot.start,
  end: addMinutes(slot.start, 50),
  durationMinutes: 50,
  court: slot.court,
  monitorId: PADEL_MONITORS.length > 0 ? PADEL_MONITORS[index % PADEL_MONITORS.length].id : undefined,
  // Capacidad operativa configurada para las clases de pádel.
  // El precio no aparece en la documentación.
  capacity: 4,
  price: undefined,
}));

/**
 * Horario de la escuela de adultos de tenis.
 * Fuente: PDF oficial «Horarios y precios escuela de adultos tenis».
 * Las plazas se configuran en 6 por sesión. Los niveles iniciales se adaptan
 * a la escala 0–7: Iniciación a las 19:00 e Intermedio a las 20:00.
 * Categorías, pistas y precio quedan pendientes de completar.
 */
export const TENNIS_CLASS_TEMPLATES: SportClassTemplate[] = [0, 1, 2, 3, 4].flatMap((day) =>
  ["19:00", "20:00"].map((start, index) => ({
    id: `tennis-adultos-${day}-${start.replace(":", "")}-${index}`,
    sport: "tennis" as const,
    category: "Adultos",
    level: index === 0 ? "Iniciación" : "Intermedio",
    day,
    start,
    end: addMinutes(start, 60),
    durationMinutes: 60,
    court: "Por asignar",
    monitorId:
      TENNIS_MONITORS.length > 0
        ? TENNIS_MONITORS[(day * 2 + index) % TENNIS_MONITORS.length].id
        : undefined,
    capacity: 6,
    price: undefined,
  }))
);

export const SPORTS_CLASS_TEMPLATES: SportClassTemplate[] = [
  ...PADEL_CLASS_TEMPLATES,
  ...TENNIS_CLASS_TEMPLATES,
];

export const SPORTS_CATEGORIES: Record<SportType, string[]> = {
  padel: ["Femenino", "Masculino"],
  tennis: ["Adultos"],
};

export const SPORTS_LEVELS: Record<SportType, string[]> = {
  padel: [
    "Iniciación",
    "Principiante",
    "Intermedio de iniciación",
    "Intermedio",
    "Intermedio alto",
    "Intermedio avanzado",
    "Competición",
  ],
  tennis: [
    "Iniciación",
    "Principiante",
    "Intermedio de iniciación",
    "Intermedio",
    "Intermedio alto",
    "Intermedio avanzado",
    "Competición",
  ],
};

export function getClassTemplates(sport: SportType): SportClassTemplate[] {
  return SPORTS_CLASS_TEMPLATES.filter((template) => template.sport === sport);
}

/**
 * Tarifas de entrenamiento personal de pádel y tenis.
 * Fuente: PDF oficial «Entrenamientos personales pádel & tenis».
 * Aplicables de lunes a viernes; fines de semana, consultar recepción.
 */
export const NORMAL_PERSONAL_TRAINING_RATES: PersonalTrainingRateTable = {
  single: { 1: 35, 2: 43, 3: 48 },
  bonus4: {
    before17: { 1: 105, 2: 125, 3: 144 },
    after17: { 1: 125, 2: 140, 3: 168 },
  },
  bonus8: {
    before17: { 1: 195, 2: 230, 3: 264 },
    after17: { 1: 235, 2: 255, 3: 312 },
  },
};

/** Tarifas independientes de entrenamiento personal en inglés. */
export const ENGLISH_PERSONAL_TRAINING_RATES: PersonalTrainingRateTable = {
  single: { 1: 40, 2: 48, 3: 60 },
  bonus4: {
    before17: { 1: 145, 2: 165, 3: 195 },
    after17: { 1: 145, 2: 165, 3: 195 },
  },
};

export const PERSONAL_TRAINING_DURATION = 60;

export const TENNIS_SCHOOL_RATES = [
  { label: "Socio", oneDay: 45, twoDays: 75 },
  { label: "No socio", oneDay: 50, twoDays: 80 },
];

export const TENNIS_SCHOOL_SCHEDULE = "Lunes a viernes · 19:00 y 20:00 · 60 min";

export const MODALITY_LABELS: Record<SportsModality, string> = {
  single: "Sesión individual",
  bonus4: "Bono de 4 sesiones",
  bonus8: "Bono de 8 sesiones",
};

export function getModalitySessions(modality: SportsModality): number {
  if (modality === "bonus4") return 4;
  if (modality === "bonus8") return 8;
  return 1;
}

/**
 * Entrenadores y disponibilidad de demostración.
 * Esta configuración está centralizada y debe validarse con recepción antes
 * de conectar la agenda real. Solo se ofrecen franjas de lunes a viernes.
 */
export const SPORTS_TRAINERS: SportsTrainer[] = [
  {
    id: "sports-carlos",
    name: "Carlos Ruiz",
    sports: ["padel", "tennis"],
    initials: "CR",
    color: "#d71920",
    availability: [
      { day: 0, start: "09:00", end: "13:00" },
      { day: 0, start: "16:00", end: "21:00" },
      { day: 1, start: "09:00", end: "13:00" },
      { day: 1, start: "16:00", end: "21:00" },
      { day: 2, start: "09:00", end: "13:00" },
      { day: 2, start: "16:00", end: "21:00" },
      { day: 3, start: "09:00", end: "13:00" },
      { day: 3, start: "16:00", end: "21:00" },
      { day: 4, start: "09:00", end: "13:00" },
      { day: 4, start: "16:00", end: "21:00" },
    ],
  },
  {
    id: "sports-diego",
    name: "Diego Torres",
    sports: ["padel", "tennis"],
    initials: "DT",
    color: "#2563eb",
    availability: [0, 1, 2, 3, 4].map((day) => ({ day, start: "08:00", end: "14:00" })),
  },
  {
    id: "sports-marta",
    name: "Marta López",
    sports: ["tennis"],
    initials: "ML",
    color: "#16a34a",
    availability: [
      { day: 0, start: "09:00", end: "13:00" },
      { day: 0, start: "16:00", end: "20:00" },
      { day: 2, start: "09:00", end: "13:00" },
      { day: 2, start: "16:00", end: "20:00" },
      { day: 4, start: "09:00", end: "13:00" },
      { day: 4, start: "16:00", end: "20:00" },
    ],
  },
  {
    id: "sports-sara",
    name: "Sara Jiménez",
    sports: ["padel"],
    initials: "SJ",
    color: "#db2777",
    availability: [0, 1, 2, 3, 4].map((day) => ({ day, start: "10:00", end: "14:00" })),
  },
];

export function getTrainersForSport(sport: SportType): SportsTrainer[] {
  return SPORTS_TRAINERS.filter((trainer) => trainer.sports.includes(sport));
}
