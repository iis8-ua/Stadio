import { useMemo, useSyncExternalStore } from "react";
import { clients as seedClients } from "../../data/users";

export type BehaviorStatus = "excellent" | "good" | "regular" | "bad";
export type BehaviorHistoryKind = "attendance" | "coach_adjustment";
export type BehaviorAttendanceStatus = "pending" | "attended" | "absent";

export interface BehaviorHistoryEntry {
  id: string;
  date: string;
  score: number;
  delta: number;
  note: string;
  kind: BehaviorHistoryKind;
  coachId?: string;
  coachName?: string;
  sessionId?: string;
  sessionLabel?: string;
  attendance?: BehaviorAttendanceStatus;
}

export interface ClientBehaviorProfile {
  clientId: string;
  /** Nota de comportamiento 1,0–10,0 con un decimal. */
  score: number;
  updatedAt: string;
  history: BehaviorHistoryEntry[];
}

export interface ClientBehaviorSummary extends ClientBehaviorProfile {
  status: BehaviorStatus;
  label: string;
}

export const BEHAVIOR_SCORE_MIN = 1;
export const BEHAVIOR_SCORE_MAX = 10;
export const BEHAVIOR_INITIAL_SCORE = 5;
export const BEHAVIOR_ATTENDED_DELTA = 0.5;
export const BEHAVIOR_ABSENT_DELTA = -0.5;

export const BEHAVIOR_LABELS: Record<BehaviorStatus, string> = {
  excellent: "Excelente",
  good: "Buen cliente",
  regular: "Regular",
  bad: "Mal cliente",
};

interface BehaviorState {
  profiles: Record<string, ClientBehaviorProfile>;
}

const STORAGE_KEY = "stadio.clientBehavior.v2";

function roundScore(value: number): number {
  return Math.round(value * 10) / 10;
}

function clampScore(value: number): number {
  return roundScore(
    Math.max(BEHAVIOR_SCORE_MIN, Math.min(BEHAVIOR_SCORE_MAX, value))
  );
}

export function formatBehaviorScore(score: number): string {
  return roundScore(score).toFixed(1).replace(".", ",");
}

export function behaviorStatusForScore(score: number): BehaviorStatus {
  if (score >= 9) return "excellent";
  if (score >= 7) return "good";
  if (score >= 5) return "regular";
  return "bad";
}

export function behaviorLabelForScore(score: number): string {
  return BEHAVIOR_LABELS[behaviorStatusForScore(score)];
}

function emptyProfile(clientId = ""): ClientBehaviorProfile {
  return {
    clientId,
    score: BEHAVIOR_INITIAL_SCORE,
    updatedAt: "",
    history: [],
  };
}

function buildSeeds(): Record<string, ClientBehaviorProfile> {
  const profiles: Record<string, ClientBehaviorProfile> = {};
  for (const client of seedClients) {
    profiles[client.id] = emptyProfile(client.id);
  }
  return profiles;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeHistory(value: unknown): BehaviorHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((raw) => {
    if (
      typeof raw.id !== "string" ||
      typeof raw.date !== "string" ||
      typeof raw.score !== "number" ||
      typeof raw.delta !== "number" ||
      typeof raw.note !== "string" ||
      (raw.kind !== "attendance" && raw.kind !== "coach_adjustment")
    ) {
      return [];
    }
    return [
      {
        id: raw.id,
        date: raw.date,
        score: clampScore(raw.score),
        delta: roundScore(raw.delta),
        note: raw.note,
        kind: raw.kind,
        ...(typeof raw.coachId === "string" ? { coachId: raw.coachId } : {}),
        ...(typeof raw.coachName === "string" ? { coachName: raw.coachName } : {}),
        ...(typeof raw.sessionId === "string" ? { sessionId: raw.sessionId } : {}),
        ...(typeof raw.sessionLabel === "string"
          ? { sessionLabel: raw.sessionLabel }
          : {}),
        ...(raw.attendance === "pending" ||
        raw.attendance === "attended" ||
        raw.attendance === "absent"
          ? { attendance: raw.attendance }
          : {}),
      },
    ];
  });
}

function normalizeProfile(value: unknown): ClientBehaviorProfile | null {
  if (!isRecord(value) || typeof value.clientId !== "string") return null;
  if (typeof value.score !== "number" || !Number.isFinite(value.score)) return null;
  return {
    clientId: value.clientId,
    score: clampScore(value.score),
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
    history: normalizeHistory(value.history),
  };
}

function read(): BehaviorState {
  const seeds = buildSeeds();
  if (typeof window === "undefined") return { profiles: seeds };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { profiles: seeds };
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed) || !isRecord(parsed.profiles)) {
      return { profiles: seeds };
    }
    const stored: Record<string, ClientBehaviorProfile> = {};
    for (const [key, value] of Object.entries(parsed.profiles)) {
      const profile = normalizeProfile(value);
      if (profile) stored[key] = profile;
    }
    return { profiles: { ...seeds, ...stored } };
  } catch {
    return { profiles: seeds };
  }
}

let state: BehaviorState = read();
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

function commit(next: BehaviorState): void {
  state = next;
  persist();
  emit();
}

export function subscribeClientBehavior(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getClientBehaviorState(): BehaviorState {
  return state;
}

export function getBehaviorProfile(clientId: string): ClientBehaviorProfile {
  return state.profiles[clientId] ?? emptyProfile(clientId);
}

export function summarizeBehavior(
  profile: ClientBehaviorProfile
): ClientBehaviorSummary {
  return {
    ...profile,
    status: behaviorStatusForScore(profile.score),
    label: behaviorLabelForScore(profile.score),
  };
}

export function useClientBehavior(clientId: string): ClientBehaviorSummary {
  const current = useSyncExternalStore(
    subscribeClientBehavior,
    getClientBehaviorState,
    getClientBehaviorState
  );
  return useMemo(
    () =>
      summarizeBehavior(
        current.profiles[clientId] ?? emptyProfile(clientId)
      ),
    [clientId, current]
  );
}

export type BehaviorMutationResult =
  | { ok: true; profile: ClientBehaviorProfile; delta: number }
  | { ok: false; message: string };

function applyProfileDelta(
  clientId: string,
  delta: number,
  entry: Omit<BehaviorHistoryEntry, "id" | "date" | "score" | "delta">
): BehaviorMutationResult {
  const step = roundScore(delta);
  if (Math.abs(step - delta) > 0.0001 || step === 0) {
    return { ok: false, message: "El ajuste debe ser en pasos de 0,1." };
  }
  const base = getBehaviorProfile(clientId);
  const target = clampScore(base.score + step);
  const applied = roundScore(target - base.score);
  if (applied === 0) {
    return {
      ok: false,
      message:
        step > 0
          ? "La nota ya está en el máximo (10,0)."
          : "La nota ya está en el mínimo (1,0).",
    };
  }
  const now = new Date().toISOString();
  const historyEntry: BehaviorHistoryEntry = {
    ...entry,
    id: `behavior-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: now,
    score: target,
    delta: applied,
  };
  const profile: ClientBehaviorProfile = {
    ...base,
    clientId,
    score: target,
    updatedAt: now,
    history: [...base.history, historyEntry].slice(-60),
  };
  commit({
    profiles: { ...state.profiles, [clientId]: profile },
  });
  return { ok: true, profile, delta: applied };
}

export function adjustClientBehaviorScore(input: {
  clientId: string;
  delta: number;
  coachId: string;
  coachName: string;
  sessionId?: string;
  sessionLabel?: string;
}): BehaviorMutationResult {
  if (!input.clientId.trim() || !input.coachId.trim() || !input.coachName.trim()) {
    return { ok: false, message: "Faltan datos del cliente o del entrenador." };
  }
  const delta = roundScore(input.delta);
  if (Math.abs(delta - input.delta) > 0.0001 || delta === 0) {
    return { ok: false, message: "El ajuste debe ser en pasos de 0,1." };
  }
  return applyProfileDelta(input.clientId, delta, {
    kind: "coach_adjustment",
    note: delta > 0 ? "Subida de nota de comportamiento" : "Bajada de nota de comportamiento",
    coachId: input.coachId,
    coachName: input.coachName,
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(input.sessionLabel ? { sessionLabel: input.sessionLabel } : {}),
  });
}

function attendanceEffect(status: BehaviorAttendanceStatus): number {
  if (status === "attended") return BEHAVIOR_ATTENDED_DELTA;
  if (status === "absent") return BEHAVIOR_ABSENT_DELTA;
  return 0;
}

/** Aplica la variación automática de nota al cambiar la asistencia de una clase deportiva (pádel/tenis). */
export function applyAttendanceBehaviorChange(input: {
  clientId: string;
  previousStatus: BehaviorAttendanceStatus;
  nextStatus: BehaviorAttendanceStatus;
  sessionId: string;
  sessionLabel?: string;
}): BehaviorMutationResult {
  const delta = roundScore(
    attendanceEffect(input.nextStatus) - attendanceEffect(input.previousStatus)
  );
  if (delta === 0) {
    return {
      ok: true,
      profile: getBehaviorProfile(input.clientId),
      delta: 0,
    };
  }
  const note =
    input.nextStatus === "attended"
      ? input.previousStatus === "absent"
        ? "Asistencia corregida"
        : "Asistencia"
      : input.nextStatus === "absent"
        ? input.previousStatus === "attended"
          ? "Ausencia corregida"
          : "Ausencia"
        : input.previousStatus === "absent"
          ? "Ausencia anulada"
          : "Asistencia anulada";
  return applyProfileDelta(input.clientId, delta, {
    kind: "attendance",
    note,
    sessionId: input.sessionId,
    ...(input.sessionLabel ? { sessionLabel: input.sessionLabel } : {}),
    attendance: input.nextStatus,
  });
}

export function resetClientBehavior(): void {
  commit({ profiles: buildSeeds() });
}
