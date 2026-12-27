import { useSyncExternalStore } from "react";

/**
 * Configuración general del gimnasio.
 *
 * En esta demo se persiste en localStorage. La capa de acceso está aislada
 * para poder sustituirla por la API cuando el backend exponga los endpoints.
 */

export interface TimeInterval {
  open: string;
  close: string;
}

export interface DayHours {
  /** Primer intervalo. Se mantiene por compatibilidad con consumidores antiguos. */
  open: string;
  /** Último intervalo. Se mantiene por compatibilidad con consumidores antiguos. */
  close: string;
  closed: boolean;
  /** Intervalos de apertura del día. Puede haber varios. */
  intervals: TimeInterval[];
}

export interface Holiday {
  id: string;
  date: string;
  description: string;
  open: string;
  close: string;
  closed: boolean;
}

export interface GymSettings {
  name: string;
  taxId: string;
  city: string;
  address: string;
  postalCode: string;
  phone: string;
  email: string;
  capacity: number;
  /** Imagen en data URL. Solo se usa como vista previa local. */
  logo?: string;
  timezone: string;
  language: "es" | "en";
  currency: "EUR" | "USD" | "GBP";
  week: DayHours[];
  holidays: Holiday[];
  updatedAt: string;
}

const STORAGE_KEY = "stadio.gymSettings.v2";

function interval(open: string, close: string): TimeInterval {
  return { open, close };
}

function day(open: string, close: string): DayHours {
  return { open, close, closed: false, intervals: [interval(open, close)] };
}

export const DEFAULT_WEEK: DayHours[] = [
  day("06:00", "22:00"),
  day("06:00", "22:00"),
  day("06:00", "22:00"),
  day("06:00", "22:00"),
  day("06:00", "22:00"),
  day("08:00", "21:00"),
  day("09:00", "20:00"),
];

export const DEFAULT_GYM_SETTINGS: GymSettings = {
  name: "STADIO Fitness Club",
  taxId: "B12345678",
  city: "Alicante",
  address: "Avenida Maisonnave 24",
  postalCode: "03001",
  phone: "+34 965 000 000",
  email: "info@stadiofitness.com",
  capacity: 200,
  timezone: "Europe/Madrid",
  language: "es",
  currency: "EUR",
  week: DEFAULT_WEEK,
  holidays: [
    {
      id: "h-2026-01-01",
      date: "2026-01-01",
      description: "Año Nuevo",
      open: "10:00",
      close: "14:00",
      closed: false,
    },
  ],
  updatedAt: new Date(0).toISOString(),
};

function cloneWeek(week: DayHours[] = DEFAULT_WEEK): DayHours[] {
  return week.map((item) => ({
    ...item,
    intervals: (item.intervals?.length ? item.intervals : [interval(item.open, item.close)]).map(
      (value) => ({ ...value })
    ),
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

function normalizeIntervals(raw: Record<string, unknown>, fallback: DayHours): TimeInterval[] {
  const source = Array.isArray(raw.intervals) ? raw.intervals : [];
  const intervals = source
    .filter(isRecord)
    .map((entry) => ({
      open: stringValue(entry.open, fallback.open),
      close: stringValue(entry.close, fallback.close),
    }))
    .filter((entry) => entry.open && entry.close);
  if (intervals.length > 0) return intervals;
  return [interval(stringValue(raw.open, fallback.open), stringValue(raw.close, fallback.close))];
}

function normalizeWeek(value: unknown): DayHours[] {
  const source = Array.isArray(value) ? value : [];
  return DEFAULT_WEEK.map((fallback, index) => {
    const raw = source[index];
    if (!isRecord(raw)) return { ...fallback, intervals: fallback.intervals.map((item) => ({ ...item })) };
    const intervals = normalizeIntervals(raw, fallback);
    return {
      open: intervals[0]?.open ?? fallback.open,
      close: intervals[intervals.length - 1]?.close ?? fallback.close,
      closed: Boolean(raw.closed),
      intervals,
    };
  });
}

function normalizeHolidays(value: unknown): Holiday[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((raw, index) => {
    const date = stringValue(raw.date, "");
    if (!date) return [];
    const open = stringValue(raw.open, "10:00");
    const close = stringValue(raw.close, "14:00");
    return [
      {
        id: stringValue(raw.id, `holiday-${date}-${index}`),
        date,
        description: stringValue(raw.description, "Día especial"),
        open,
        close,
        closed: Boolean(raw.closed),
      },
    ];
  });
}

function defaultSettings(): GymSettings {
  return {
    ...DEFAULT_GYM_SETTINGS,
    week: cloneWeek(),
    holidays: DEFAULT_GYM_SETTINGS.holidays.map((holiday) => ({ ...holiday })),
  };
}

function normalize(value: unknown): GymSettings {
  if (!isRecord(value)) return defaultSettings();
  const language = value.language === "en" ? "en" : "es";
  const currency = value.currency === "USD" || value.currency === "GBP" ? value.currency : "EUR";
  return {
    name: stringValue(value.name, DEFAULT_GYM_SETTINGS.name),
    taxId: stringValue(value.taxId, DEFAULT_GYM_SETTINGS.taxId),
    city: stringValue(value.city, DEFAULT_GYM_SETTINGS.city),
    address: stringValue(value.address, DEFAULT_GYM_SETTINGS.address),
    postalCode: stringValue(value.postalCode, DEFAULT_GYM_SETTINGS.postalCode),
    phone: stringValue(value.phone, DEFAULT_GYM_SETTINGS.phone),
    email: stringValue(value.email, DEFAULT_GYM_SETTINGS.email),
    capacity:
      typeof value.capacity === "number" && value.capacity > 0
        ? value.capacity
        : DEFAULT_GYM_SETTINGS.capacity,
    logo: typeof value.logo === "string" && value.logo ? value.logo : undefined,
    timezone: stringValue(value.timezone, DEFAULT_GYM_SETTINGS.timezone),
    language,
    currency,
    week: normalizeWeek(value.week),
    holidays: normalizeHolidays(value.holidays),
    updatedAt: stringValue(value.updatedAt, DEFAULT_GYM_SETTINGS.updatedAt),
  };
}

function read(): GymSettings {
  if (typeof window === "undefined") return normalize(null);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalize(null);
    return normalize(JSON.parse(raw) as unknown);
  } catch {
    return normalize(null);
  }
}

let settings: GymSettings = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getGymSettings(): GymSettings {
  return settings;
}

export function useGymSettings(): GymSettings {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getGymSettings,
    getGymSettings
  );
}

export function updateGymSettings(patch: Partial<GymSettings>): void {
  settings = {
    ...settings,
    ...patch,
    week: patch.week ? normalizeWeek(patch.week) : settings.week,
    holidays: patch.holidays ? normalizeHolidays(patch.holidays) : settings.holidays,
    updatedAt: new Date().toISOString(),
  };
  persist();
  emit();
}

export function resetGymSettings(): void {
  settings = normalize(DEFAULT_GYM_SETTINGS);
  persist();
  emit();
}

/** Horario efectivo del día actual, aplicando excepciones del calendario. */
export function getTodayHours(): DayHours {
  const today = new Date();
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return getHoursForDate(iso);
}

export function getHolidayForDate(dateIso: string): Holiday | undefined {
  return settings.holidays.find((holiday) => holiday.date === dateIso);
}

/** Horario efectivo de una fecha ISO; una excepción prevalece sobre el semanal. */
export function getHoursForDate(dateIso: string): DayHours {
  const holiday = getHolidayForDate(dateIso);
  if (holiday) {
    return {
      open: holiday.open,
      close: holiday.close,
      closed: holiday.closed,
      intervals: holiday.closed ? [] : [interval(holiday.open, holiday.close)],
    };
  }
  const index = (new Date(`${dateIso}T12:00:00`).getDay() + 6) % 7;
  return settings.week[index] ?? settings.week[0];
}

export function minutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return NaN;
  return hours * 60 + minutes;
}

export function validateWeek(week: DayHours[]): string | null {
  for (let index = 0; index < week.length; index += 1) {
    const dayValue = week[index];
    if (!dayValue || dayValue.closed) continue;
    if (dayValue.intervals.length === 0) return "Cada día abierto necesita al menos un intervalo.";
    const ordered = [...dayValue.intervals].sort((a, b) => minutesOf(a.open) - minutesOf(b.open));
    for (let position = 0; position < ordered.length; position += 1) {
      const current = ordered[position];
      if (!current.open || !current.close) return "Todos los intervalos deben tener apertura y cierre.";
      if (minutesOf(current.open) >= minutesOf(current.close)) {
        return "La hora de apertura debe ser anterior a la de cierre.";
      }
      if (position > 0 && minutesOf(ordered[position - 1].close) > minutesOf(current.open)) {
        return "Los intervalos de un mismo día no pueden solaparse.";
      }
    }
  }
  return null;
}

export function validateHoliday(holiday: Holiday): string | null {
  if (!holiday.date) return "Selecciona una fecha.";
  if (!holiday.description.trim()) return "Añade una descripción para la excepción.";
  if (holiday.closed) return null;
  if (!holiday.open || !holiday.close) return "Indica el horario especial.";
  if (minutesOf(holiday.open) >= minutesOf(holiday.close)) {
    return "La hora de apertura debe ser anterior a la de cierre.";
  }
  return null;
}
