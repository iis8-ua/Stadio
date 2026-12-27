import { useSyncExternalStore } from "react";
import type { SportType } from "../../types";
import { SPORTS_CLASS_TEMPLATES } from "./sportsConfig";
import { getAdminSportsState } from "./adminSportsStore";
import type { PlayerSportProfile } from "./sportsProfile";

export const SPORT_LEVEL_MIN = 0;
export const SPORT_LEVEL_MAX = 7;

export interface SportLevelConfig {
  id: string;
  sport: SportType;
  name: string;
  minRating: number;
  maxRating: number;
  color: string;
  active: boolean;
  order: number;
}

export interface SportLevelInput {
  name: string;
  minRating: number;
  maxRating: number;
  color?: string;
  active?: boolean;
}

const STORAGE_KEY = "stadio.sportLevels.v1";

const BASE_LEVELS: {
  slug: string;
  name: string;
  minRating: number;
  maxRating: number;
  color: string;
}[] = [
  { slug: "iniciacion", name: "Iniciación", minRating: 0, maxRating: 0.99, color: "#22c55e" },
  { slug: "principiante", name: "Principiante", minRating: 1, maxRating: 1.49, color: "#84cc16" },
  { slug: "intermedio-iniciacion", name: "Intermedio de iniciación", minRating: 1.5, maxRating: 2.4, color: "#eab308" },
  { slug: "intermedio", name: "Intermedio", minRating: 2.5, maxRating: 3.4, color: "#f97316" },
  { slug: "intermedio-alto", name: "Intermedio alto", minRating: 3.5, maxRating: 4.4, color: "#ef4444" },
  { slug: "intermedio-avanzado", name: "Intermedio avanzado", minRating: 4.5, maxRating: 5.4, color: "#a855f7" },
  { slug: "competicion", name: "Competición", minRating: 5.5, maxRating: 7, color: "#111111" },
];

function defaultLevelsForSport(sport: SportType): SportLevelConfig[] {
  return BASE_LEVELS.map((level, index) => ({
    id: `${sport}-${level.slug}`,
    sport,
    name: level.name,
    minRating: level.minRating,
    maxRating: level.maxRating,
    color: level.color,
    active: true,
    order: index,
  }));
}

export const DEFAULT_SPORT_LEVELS: Record<SportType, SportLevelConfig[]> = {
  padel: defaultLevelsForSport("padel"),
  tennis: defaultLevelsForSport("tennis"),
};

const SPORTS: SportType[] = ["padel", "tennis"];
const LEVEL_ALIASES: Record<string, string> = {
  medio: "intermedio",
  avanzado: "intermedio avanzado",
  inicio: "iniciacion",
};

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeLevel(
  value: unknown,
  sport: SportType,
  fallbackOrder: number
): SportLevelConfig | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.minRating !== "number" ||
    typeof value.maxRating !== "number"
  ) {
    return null;
  }
  return {
    id: value.id,
    sport,
    name: value.name.trim(),
    minRating: value.minRating,
    maxRating: value.maxRating,
    color: typeof value.color === "string" && value.color ? value.color : "#d71920",
    active: value.active !== false,
    order: typeof value.order === "number" ? value.order : fallbackOrder,
  };
}

function sortLevels(list: SportLevelConfig[]): SportLevelConfig[] {
  return [...list]
    .sort((a, b) => a.minRating - b.minRating || a.order - b.order)
    .map((level, index) => ({ ...level, order: index }));
}

function normalizeMap(value: unknown): Record<SportType, SportLevelConfig[]> {
  const output: Record<SportType, SportLevelConfig[]> = {
    padel: defaultLevelsForSport("padel"),
    tennis: defaultLevelsForSport("tennis"),
  };
  if (!isRecord(value)) return output;
  for (const sport of SPORTS) {
    const raw = value[sport];
    if (!Array.isArray(raw)) continue;
    const levels = raw
      .map((item, index) => normalizeLevel(item, sport, index))
      .filter((item): item is SportLevelConfig => item !== null);
    if (levels.length > 0) output[sport] = sortLevels(levels);
  }
  return output;
}

function cloneDefaults(): Record<SportType, SportLevelConfig[]> {
  return {
    padel: defaultLevelsForSport("padel"),
    tennis: defaultLevelsForSport("tennis"),
  };
}

function read(): Record<SportType, SportLevelConfig[]> {
  if (typeof window === "undefined") return cloneDefaults();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaults();
    return normalizeMap(JSON.parse(raw) as unknown);
  } catch {
    return cloneDefaults();
  }
}

let state: Record<SportType, SportLevelConfig[]> = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: Record<SportType, SportLevelConfig[]>): void {
  state = {
    padel: sortLevels(next.padel),
    tennis: sortLevels(next.tennis),
  };
  persist();
  emit();
}

export function subscribeSportLevels(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSportsLevels(sport: SportType): SportLevelConfig[] {
  return state[sport];
}

export function useSportsLevels(sport: SportType): SportLevelConfig[] {
  return useSyncExternalStore(
    subscribeSportLevels,
    () => state[sport],
    () => state[sport]
  );
}

export function getSportLevelById(
  sport: SportType,
  id: string
): SportLevelConfig | undefined {
  return state[sport].find((level) => level.id === id);
}

export function resolveSportLevel(
  sport: SportType,
  value: string | undefined | null
): SportLevelConfig | undefined {
  if (!value) return undefined;
  const levels = state[sport];
  const normalized = normalizeText(value);
  if (!normalized || normalized === "por confirmar") return undefined;
  const direct = levels.find(
    (level) =>
      level.id === value ||
      normalizeText(level.name) === normalized ||
      normalizeText(level.id) === normalized
  );
  if (direct) return direct;
  const alias = LEVEL_ALIASES[normalized];
  if (alias) {
    return levels.find(
      (level) => level.active && normalizeText(level.name) === alias
    );
  }
  return undefined;
}

export function getLevelForRating(
  sport: SportType,
  rating: number,
  levels: SportLevelConfig[] = state[sport]
): SportLevelConfig | undefined {
  const active = levels
    .filter((level) => level.active)
    .sort((a, b) => a.minRating - b.minRating);
  if (active.length === 0) return undefined;
  const exact = active.find(
    (level) => rating >= level.minRating - 0.0001 && rating <= level.maxRating + 0.0001
  );
  if (exact) return exact;
  const below = active.filter((level) => level.minRating <= rating);
  return below[below.length - 1] ?? active[0];
}

export function formatSportRating(value: number): string {
  return value.toFixed(2).replace(".", ",");
}

export function sportRatingLabel(
  sport: SportType,
  rating: number,
  levels: SportLevelConfig[] = state[sport]
): string {
  const level = getLevelForRating(sport, rating, levels);
  return `${formatSportRating(rating)} · ${level?.name ?? "Sin categoría"}`;
}

function validateName(
  list: SportLevelConfig[],
  name: string,
  ignoreId?: string
): string | null {
  const clean = name.trim();
  if (clean.length < 2) return "El nombre debe tener al menos 2 caracteres.";
  if (clean.length > 50) return "El nombre no puede superar 50 caracteres.";
  if (
    list.some(
      (level) =>
        level.id !== ignoreId && normalizeText(level.name) === normalizeText(clean)
    )
  ) {
    return "Ya existe un nivel con ese nombre en este deporte.";
  }
  return null;
}

export function validateSportLevels(list: SportLevelConfig[]): string | null {
  const active = list
    .filter((level) => level.active)
    .sort((a, b) => a.minRating - b.minRating);
  if (active.length === 0) return "Debe existir al menos un nivel activo.";
  for (const level of active) {
    if (!level.name.trim()) return "Todos los niveles deben tener nombre.";
    if (
      !Number.isFinite(level.minRating) ||
      !Number.isFinite(level.maxRating) ||
      level.minRating < SPORT_LEVEL_MIN ||
      level.maxRating > SPORT_LEVEL_MAX ||
      level.minRating >= level.maxRating
    ) {
      return `El nivel "${level.name}" debe tener un rango válido dentro de 0–7.`;
    }
  }
  if (Math.abs(active[0].minRating - SPORT_LEVEL_MIN) > 0.001) {
    return "El primer nivel activo debe empezar en 0.";
  }
  if (Math.abs(active[active.length - 1].maxRating - SPORT_LEVEL_MAX) > 0.001) {
    return "El último nivel activo debe terminar en 7.";
  }
  for (let index = 0; index < active.length; index += 1) {
    for (let other = index + 1; other < active.length; other += 1) {
      if (normalizeText(active[index].name) === normalizeText(active[other].name)) {
        return "No puede haber dos niveles activos con el mismo nombre.";
      }
    }
    if (index === 0) continue;
    if (active[index].minRating < active[index - 1].maxRating - 0.0001) {
      return `Los rangos de "${active[index - 1].name}" y "${active[index].name}" se solapan.`;
    }
  }
  return null;
}

function slugify(value: string): string {
  return normalizeText(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function validateRange(list: SportLevelConfig[], input: SportLevelInput): string | null {
  if (!Number.isFinite(input.minRating) || !Number.isFinite(input.maxRating)) {
    return "Indica valores numéricos válidos.";
  }
  if (input.minRating < SPORT_LEVEL_MIN || input.maxRating > SPORT_LEVEL_MAX) {
    return "El rango debe estar entre 0 y 7.";
  }
  if (input.minRating >= input.maxRating) {
    return "El valor mínimo debe ser menor que el máximo.";
  }
  const nameError = validateName(list, input.name);
  if (nameError) return nameError;
  return null;
}

export interface SportLevelFormResult {
  ok: boolean;
  error?: string;
  level?: SportLevelConfig;
}

export function createSportLevel(
  sport: SportType,
  input: SportLevelInput
): SportLevelFormResult {
  const current = state[sport];
  const error = validateRange(current, input);
  if (error) return { ok: false, error };

  const base = slugify(input.name) || "nivel";
  let id = `${sport}-${base}`;
  let suffix = 2;
  while (current.some((level) => level.id === id) || getSportLevelById(sport, id)) {
    id = `${sport}-${base}-${suffix}`;
    suffix += 1;
  }
  const level: SportLevelConfig = {
    id,
    sport,
    name: input.name.trim(),
    minRating: input.minRating,
    maxRating: input.maxRating,
    color: input.color?.trim() || "#d71920",
    active: input.active !== false,
    order: current.length,
  };
  const candidate = [...current, level];
  const validationError = validateSportLevels(candidate);
  if (validationError) return { ok: false, error: validationError };

  commit({ ...state, [sport]: candidate });
  return { ok: true, level };
}

export function updateSportLevel(
  sport: SportType,
  id: string,
  input: SportLevelInput
): SportLevelFormResult {
  const current = state[sport];
  const existing = current.find((level) => level.id === id);
  if (!existing) return { ok: false, error: "El nivel no existe." };
  if (!Number.isFinite(input.minRating) || !Number.isFinite(input.maxRating)) {
    return { ok: false, error: "Indica valores numéricos válidos." };
  }
  if (input.minRating < SPORT_LEVEL_MIN || input.maxRating > SPORT_LEVEL_MAX) {
    return { ok: false, error: "El rango debe estar entre 0 y 7." };
  }
  if (input.minRating >= input.maxRating) {
    return { ok: false, error: "El valor mínimo debe ser menor que el máximo." };
  }
  const nameError = validateName(current, input.name, id);
  if (nameError) return { ok: false, error: nameError };

  const updated: SportLevelConfig = {
    ...existing,
    name: input.name.trim(),
    minRating: input.minRating,
    maxRating: input.maxRating,
    color: input.color?.trim() || existing.color,
    active: input.active !== false,
  };
  const candidate = current.map((level) => (level.id === id ? updated : level));
  const validationError = validateSportLevels(candidate);
  if (validationError) return { ok: false, error: validationError };

  commit({ ...state, [sport]: candidate });
  return { ok: true, level: updated };
}

export function sportLevelUsage(sport: SportType, level: SportLevelConfig): number {
  const matches = (value: string | undefined) =>
    resolveSportLevel(sport, value)?.id === level.id;
  let count = 0;
  count += SPORTS_CLASS_TEMPLATES.filter(
    (template) => template.sport === sport && matches(template.level)
  ).length;
  const adminState = getAdminSportsState();
  count += adminState.customSessions.filter(
    (session) => session.sport === sport && matches(session.level)
  ).length;
  count += adminState.customActivities.filter(
    (activity) => activity.sport === sport && matches(activity.level)
  ).length;
  return count;
}

export function deleteSportLevel(
  sport: SportType,
  id: string
): { ok: true } | { ok: false; error: string } {
  const current = state[sport];
  const target = current.find((level) => level.id === id);
  if (!target) return { ok: false, error: "El nivel no existe." };
  if (current.filter((level) => level.active).length <= 1 && target.active) {
    return { ok: false, error: "Debe existir al menos un nivel activo." };
  }
  const usage = sportLevelUsage(sport, target);
  if (usage > 0) {
    return {
      ok: false,
      error: `No se puede eliminar "${target.name}": hay ${usage} ${
        usage === 1 ? "clase o sesión asociada" : "clases o sesiones asociadas"
      }.`,
    };
  }
  const candidate = current.filter((level) => level.id !== id);
  const validationError = validateSportLevels(candidate);
  if (validationError) return { ok: false, error: validationError };
  commit({ ...state, [sport]: candidate });
  return { ok: true };
}

export function resetSportLevels(): void {
  commit(cloneDefaults());
}

export type ControlledBookingCheck =
  | { ok: true; level?: SportLevelConfig; playerLevel?: SportLevelConfig }
  | {
      ok: false;
      code: "level_required" | "level_too_high";
      message: string;
      level: SportLevelConfig;
      playerLevel?: SportLevelConfig;
    };

/**
 * Regla de reserva controlada: el cliente solo puede reservar si su nivel
 * numérico es menor o igual al máximo del nivel de la clase/evento.
 */
export function validateControlledBooking(input: {
  sport: SportType;
  sessionLevel: string | undefined | null;
  profile: PlayerSportProfile | undefined;
  levels?: SportLevelConfig[];
}): ControlledBookingCheck {
  const { sport, sessionLevel, profile } = input;
  const levels = input.levels ?? state[sport];
  const level = resolveSportLevel(sport, sessionLevel);
  if (!level || !level.active) return { ok: true };

  if (!profile || !profile.questionnaireDone) {
    return {
      ok: false,
      code: "level_required",
      message:
        "Completa el cuestionario de tu nivel deportivo para poder reservar clases con nivel.",
      level,
    };
  }
  const playerLevel = getLevelForRating(sport, profile.rating, levels);
  if (profile.rating > level.maxRating + 0.0001) {
    return {
      ok: false,
      code: "level_too_high",
      message: `Tu nivel ${formatSportRating(profile.rating)}${
        playerLevel ? ` (${playerLevel.name})` : ""
      } supera el nivel máximo de esta clase: ${formatSportRating(level.maxRating)} (${level.name}).`,
      level,
      playerLevel,
    };
  }
  return { ok: true, level, playerLevel };
}
