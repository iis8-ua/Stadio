import { useSyncExternalStore } from "react";
import type { SportType } from "../../types";
import { clients as seedClients } from "../../data/users";

export type RatingHistoryKind = "questionnaire" | "coach_adjustment";

export interface RatingHistoryEntry {
  id: string;
  date: string;
  rating: number;
  delta: number;
  note: string;
  kind: RatingHistoryKind;
  /** Entrenador que realizó el ajuste, si aplica. */
  coachId?: string;
  coachName?: string;
  /** Sesión o clase en la que se realizó el ajuste. */
  sessionId?: string;
  sessionLabel?: string;
}

export interface PlayerSportProfile {
  clientId: string;
  sport: SportType;
  /** Nivel numérico 0–7. */
  rating: number;
  questionnaireDone: boolean;
  updatedAt: string;
  history: RatingHistoryEntry[];
}

type ProfileMap = Record<string, PlayerSportProfile>;

const STORAGE_KEY = "stadio.sportsProfiles.v2";
const SPORTS: SportType[] = ["padel", "tennis"];

const EMPTY_PROFILE: PlayerSportProfile = {
  clientId: "",
  sport: "padel",
  rating: 0,
  questionnaireDone: false,
  updatedAt: "",
  history: [],
};

function keyFor(clientId: string, sport: SportType): string {
  return `${clientId}:${sport}`;
}

const SEED_RATINGS: Record<string, { padel: number; tennis: number }> = {
  c1: { padel: 2.2, tennis: 1.2 },
  c2: { padel: 0.65, tennis: 0.8 },
  c3: { padel: 3.2, tennis: 2.6 },
  c4: { padel: 1.3, tennis: 1.1 },
  c5: { padel: 3.9, tennis: 3.4 },
  c6: { padel: 2.7, tennis: 1.9 },
  c7: { padel: 4.8, tennis: 4.1 },
  c8: { padel: 1.05, tennis: 0.7 },
  c9: { padel: 3.55, tennis: 3.05 },
  c10: { padel: 2.95, tennis: 2.25 },
};

function seedProfile(clientId: string, sport: SportType, rating: number): PlayerSportProfile {
  const updatedAt = "2026-12-01T10:00:00.000Z";
  return {
    clientId,
    sport,
    rating,
    questionnaireDone: true,
    updatedAt,
    history: [
      {
        id: `hist-seed-${clientId}-${sport}`,
        date: updatedAt,
        rating,
        delta: 0,
        note: "Nivel inicial (cuestionario)",
        kind: "questionnaire",
      },
    ],
  };
}

function buildSeeds(): ProfileMap {
  const map: ProfileMap = {};
  for (const client of seedClients) {
    for (const sport of SPORTS) {
      const rating = SEED_RATINGS[client.id]?.[sport] ?? 1.0;
      map[keyFor(client.id, sport)] = seedProfile(client.id, sport, rating);
    }
  }
  return map;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeKind(value: unknown, note: string): RatingHistoryKind {
  if (value === "questionnaire" || value === "coach_adjustment") return value;
  return note.toLowerCase().includes("cuestionario") ? "questionnaire" : "coach_adjustment";
}

function normalizeHistory(value: unknown): RatingHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .flatMap((raw) => {
      if (
        typeof raw.id !== "string" ||
        typeof raw.date !== "string" ||
        typeof raw.rating !== "number" ||
        typeof raw.delta !== "number" ||
        typeof raw.note !== "string"
      ) {
        return [];
      }
      return [
        {
          id: raw.id,
          date: raw.date,
          rating: raw.rating,
          delta: raw.delta,
          note: raw.note,
          kind: normalizeKind(raw.kind, raw.note),
          ...(typeof raw.coachId === "string" ? { coachId: raw.coachId } : {}),
          ...(typeof raw.coachName === "string" ? { coachName: raw.coachName } : {}),
          ...(typeof raw.sessionId === "string" ? { sessionId: raw.sessionId } : {}),
          ...(typeof raw.sessionLabel === "string"
            ? { sessionLabel: raw.sessionLabel }
            : {}),
        },
      ];
    });
}

function normalizeProfile(value: unknown): PlayerSportProfile | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.clientId !== "string" ||
    (value.sport !== "padel" && value.sport !== "tennis") ||
    typeof value.rating !== "number"
  ) {
    return null;
  }
  return {
    clientId: value.clientId,
    sport: value.sport,
    rating: Math.max(0, Math.min(7, Math.round(value.rating * 100) / 100)),
    questionnaireDone: value.questionnaireDone === true,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
    history: normalizeHistory(value.history),
  };
}

function read(): ProfileMap {
  const seeds = buildSeeds();
  if (typeof window === "undefined") return seeds;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seeds;
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return seeds;
    const stored: ProfileMap = {};
    for (const [key, value] of Object.entries(parsed)) {
      const profile = normalizeProfile(value);
      if (profile) stored[key] = profile;
    }
    return { ...seeds, ...stored };
  } catch {
    return seeds;
  }
}

let profiles: ProfileMap = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: ProfileMap): void {
  profiles = next;
  persist();
  emit();
}

export function subscribeSportsProfiles(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSportsProfile(
  clientId: string,
  sport: SportType
): PlayerSportProfile {
  const profile = profiles[keyFor(clientId, sport)];
  return profile ?? EMPTY_PROFILE;
}

export function useSportsProfile(
  clientId: string | undefined | null,
  sport: SportType
): PlayerSportProfile {
  return useSyncExternalStore(
    subscribeSportsProfiles,
    () => (clientId ? getSportsProfile(clientId, sport) : EMPTY_PROFILE),
    () => (clientId ? getSportsProfile(clientId, sport) : EMPTY_PROFILE)
  );
}

export function getAllSportsProfiles(): ProfileMap {
  return profiles;
}

export function saveSportsProfile(profile: PlayerSportProfile): void {
  const normalized = normalizeProfile(profile);
  if (!normalized) return;
  commit({
    ...profiles,
    [keyFor(normalized.clientId, normalized.sport)]: {
      ...normalized,
      updatedAt: normalized.updatedAt || new Date().toISOString(),
    },
  });
}

export function updateSportsProfile(
  clientId: string,
  sport: SportType,
  patch: Partial<PlayerSportProfile>
): PlayerSportProfile {
  const base = getSportsProfile(clientId, sport);
  const next: PlayerSportProfile = {
    ...base,
    ...patch,
    clientId,
    sport,
    updatedAt: new Date().toISOString(),
  };
  saveSportsProfile(next);
  return next;
}

export function applyQuestionnaireResult(
  clientId: string,
  sport: SportType,
  rating: number
): PlayerSportProfile {
  const base = getSportsProfile(clientId, sport);
  const rounded = Math.round(Math.max(0, Math.min(7, rating)) * 100) / 100;
  const now = new Date().toISOString();
  const entry: RatingHistoryEntry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: now,
    rating: rounded,
    delta: Math.round((rounded - base.rating) * 100) / 100,
    note: base.questionnaireDone
      ? "Nivel actualizado con el cuestionario"
      : "Nivel inicial (cuestionario)",
    kind: "questionnaire",
  };
  const next: PlayerSportProfile = {
    ...base,
    clientId,
    sport,
    rating: rounded,
    questionnaireDone: true,
    updatedAt: now,
    history: [...base.history, entry].slice(-40),
  };
  saveSportsProfile(next);
  return next;
}

export interface AdjustPlayerLevelInput {
  clientId: string;
  sport: SportType;
  /** Debe ser múltiplo de 0,1 (por ejemplo 0.1 o -0.1). */
  delta: number;
  coachId: string;
  coachName: string;
  sessionId?: string;
  sessionLabel?: string;
}

export type AdjustPlayerLevelResult =
  | { ok: true; profile: PlayerSportProfile; delta: number }
  | { ok: false; message: string };

/** Sube o baja el nivel del jugador en décimas y registra quién lo hizo. */
export function adjustPlayerSportLevel(
  input: AdjustPlayerLevelInput
): AdjustPlayerLevelResult {
  if (!input.clientId.trim() || !input.coachId.trim() || !input.coachName.trim()) {
    return { ok: false, message: "Faltan datos del jugador o del entrenador." };
  }
  if (!Number.isFinite(input.delta)) {
    return { ok: false, message: "El ajuste de nivel no es válido." };
  }
  const step = Math.round(input.delta * 10) / 10;
  if (Math.abs(step - input.delta) > 0.0001 || step === 0) {
    return { ok: false, message: "El ajuste debe ser en pasos de 0,1." };
  }

  const base = getSportsProfile(input.clientId, input.sport);
  const target = Math.round(Math.max(0, Math.min(7, base.rating + step)) * 100) / 100;
  const applied = Math.round((target - base.rating) * 100) / 100;
  if (applied === 0) {
    return {
      ok: false,
      message:
        step > 0
          ? "El jugador ya tiene el nivel máximo (7,00)."
          : "El jugador ya tiene el nivel mínimo (0,00).",
    };
  }

  const now = new Date().toISOString();
  const entry: RatingHistoryEntry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: now,
    rating: target,
    delta: applied,
    note: `${applied > 0 ? "Subida" : "Bajada"} de nivel`,
    kind: "coach_adjustment",
    coachId: input.coachId,
    coachName: input.coachName,
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(input.sessionLabel ? { sessionLabel: input.sessionLabel } : {}),
  };
  const next: PlayerSportProfile = {
    ...base,
    clientId: input.clientId,
    sport: input.sport,
    rating: target,
    questionnaireDone: true,
    updatedAt: now,
    history: [...base.history, entry].slice(-40),
  };
  saveSportsProfile(next);
  return { ok: true, profile: next, delta: applied };
}

/** Restablece los perfiles semilla en pruebas. */
export function resetSportsProfiles(): void {
  commit(buildSeeds());
}
