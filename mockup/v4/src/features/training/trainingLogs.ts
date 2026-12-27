import { useMemo, useSyncExternalStore } from "react";
import { clients } from "../../data/users";
import { findEmployeeById } from "../../data/employees";
import { hasMembershipAddon } from "../membership/membershipStore";
import { getAssignedTrainerId } from "../trainer/personalTrainer";
import { toLocalDateKey } from "../../utils/date";
import {
  getAllFinishedTrainings,
  type FinishedExercise,
  type FinishedExerciseSetDetail,
  type FinishedTraining,
} from "./trainingHistory";

export interface RecordedTrainingExerciseInput {
  exerciseId?: string;
  catalogId?: string;
  name: string;
  muscle?: string;
  notes?: string;
  setDetails: { weight: number; reps: number }[];
}

export interface SaveRecordedTrainingInput {
  clientId: string;
  trainerId: string;
  trainerName?: string;
  routineId?: string;
  routineName: string;
  goal: string;
  durationMinutes: number;
  exercises: RecordedTrainingExerciseInput[];
  date?: string;
  time?: string;
}

export interface RecordedTraining extends FinishedTraining {
  clientId: string;
  trainerId: string;
  routineId?: string;
  recordedAt: string;
}

const STORAGE_KEY = "stadio.trainingLogs.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeSetDetails(value: unknown): FinishedExerciseSetDetail[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isRecord).flatMap((raw) => {
    if (typeof raw.weight !== "number" || !Number.isFinite(raw.weight)) return [];
    if (typeof raw.reps !== "number" && typeof raw.reps !== "string") return [];
    return [{ weight: raw.weight, reps: raw.reps }];
  });
}

function normalizeExercise(value: unknown): FinishedExercise | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.name !== "string" ||
    typeof value.sets !== "number" ||
    typeof value.reps !== "string" ||
    typeof value.weight !== "number"
  ) {
    return null;
  }
  const setDetails = normalizeSetDetails(value.setDetails);
  return {
    name: value.name,
    sets: Math.max(0, Math.round(value.sets)),
    reps: value.reps,
    weight: value.weight,
    ...(setDetails.length > 0 ? { setDetails } : {}),
    ...(typeof value.bodyPart === "string" ? { bodyPart: value.bodyPart } : {}),
    ...(typeof value.image === "string" ? { image: value.image } : {}),
    ...(typeof value.notes === "string" ? { notes: value.notes } : {}),
    ...(typeof value.catalogId === "string" ? { catalogId: value.catalogId } : {}),
  };
}

function normalizeRecordedTraining(value: unknown): RecordedTraining | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.clientId !== "string" ||
    typeof value.trainerId !== "string" ||
    typeof value.routine !== "string" ||
    typeof value.goal !== "string" ||
    typeof value.date !== "string" ||
    typeof value.time !== "string" ||
    typeof value.duration !== "number" ||
    typeof value.volume !== "number" ||
    typeof value.calories !== "number" ||
    typeof value.recordedAt !== "string" ||
    !Array.isArray(value.exercises)
  ) {
    return null;
  }
  const exercises = value.exercises
    .map(normalizeExercise)
    .filter((item): item is FinishedExercise => item !== null);
  if (exercises.length === 0) return null;
  return {
    id: value.id,
    clientId: value.clientId,
    trainerId: value.trainerId,
    ...(typeof value.routineId === "string" ? { routineId: value.routineId } : {}),
    ...(typeof value.trainerName === "string"
      ? { trainerName: value.trainerName }
      : {}),
    routine: value.routine,
    goal: value.goal,
    date: value.date,
    time: value.time,
    duration: value.duration,
    volume: value.volume,
    calories: value.calories,
    exercises,
    recordedAt: value.recordedAt,
  };
}

function read(): RecordedTraining[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeRecordedTraining)
      .filter((item): item is RecordedTraining => item !== null);
  } catch {
    return [];
  }
}

let logs: RecordedTraining[] = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: RecordedTraining[]): void {
  logs = next;
  persist();
  emit();
}

export function subscribeTrainingLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRecordedTrainings(clientId?: string): RecordedTraining[] {
  return clientId ? logs.filter((log) => log.clientId === clientId) : logs;
}

export function useRecordedTrainings(): RecordedTraining[] {
  return useSyncExternalStore(
    subscribeTrainingLogs,
    getRecordedTrainings,
    getRecordedTrainings
  );
}

/** Entrenamientos registrados por el entrenador para un cliente concreto. */
export function useClientRecordedTrainings(clientId: string): RecordedTraining[] {
  const recorded = useRecordedTrainings();
  return useMemo(
    () => recorded.filter((log) => log.clientId === clientId),
    [clientId, recorded]
  );
}

/** Une un historial base con los entrenamientos registrados, ordenado cronológicamente. */
export function mergeTrainingHistory(
  base: FinishedTraining[],
  recorded: FinishedTraining[]
): FinishedTraining[] {
  return [...base, ...recorded].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
  );
}

/** Historial del cliente = historial demo + entrenamientos registrados por su entrenador. */
export function getClientTrainingHistory(clientId: string): FinishedTraining[] {
  return mergeTrainingHistory(
    getAllFinishedTrainings(),
    getRecordedTrainings(clientId)
  );
}

export function useClientTrainingHistory(clientId: string): FinishedTraining[] {
  const recorded = useClientRecordedTrainings(clientId);
  return useMemo(
    () => mergeTrainingHistory(getAllFinishedTrainings(), recorded),
    [recorded]
  );
}

export type SaveRecordedTrainingResult =
  | { ok: true; training: RecordedTraining }
  | { ok: false; message: string };

function localDateTime(date: Date): { dateKey: string; time: string } {
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(
    date.getMinutes()
  ).padStart(2, "0")}`;
  return { dateKey: toLocalDateKey(date), time };
}

export function saveRecordedTraining(
  input: SaveRecordedTrainingInput
): SaveRecordedTrainingResult {
  const client = clients.find((item) => item.id === input.clientId);
  if (!client || client.status !== "active") {
    return { ok: false, message: "El cliente no está disponible o está inactivo." };
  }
  if (!hasMembershipAddon(input.clientId, "pt")) {
    return {
      ok: false,
      message:
        "El cliente necesita el complemento Personal Trainer (PT) para registrar entrenamientos.",
    };
  }
  if (getAssignedTrainerId(input.clientId) !== input.trainerId) {
    return {
      ok: false,
      message: "Solo el entrenador personal asignado puede registrar entrenamientos de este cliente.",
    };
  }
  const trainer = findEmployeeById(input.trainerId);
  if (!trainer || trainer.status !== "Activo" || !trainer.roles.includes("personal")) {
    return {
      ok: false,
      message: "El entrenador no está activo o no tiene el rol de entrenador personal.",
    };
  }
  if (!input.routineName.trim()) {
    return { ok: false, message: "La rutina no tiene nombre." };
  }
  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes <= 0) {
    return { ok: false, message: "La duración debe ser mayor que cero." };
  }
  if (!Array.isArray(input.exercises) || input.exercises.length === 0) {
    return { ok: false, message: "Añade al menos un ejercicio al entrenamiento." };
  }

  let volume = 0;
  const exercises: FinishedExercise[] = [];
  for (const exercise of input.exercises) {
    const name = exercise.name.trim();
    if (!name) {
      return { ok: false, message: "Todos los ejercicios deben tener nombre." };
    }
    const details = exercise.setDetails.map((set) => ({
      weight: Math.max(0, Number.isFinite(set.weight) ? set.weight : 0),
      reps: Math.max(0, Math.round(Number.isFinite(set.reps) ? set.reps : 0)),
    }));
    if (details.length === 0) {
      return { ok: false, message: `El ejercicio "${name}" necesita al menos una serie.` };
    }
    if (details.some((set) => set.reps <= 0)) {
      return {
        ok: false,
        message: `El ejercicio "${name}" tiene series sin repeticiones válidas.`,
      };
    }
    for (const set of details) {
      volume += set.weight * set.reps;
    }
    const first = details[0];
    const allSameReps = details.every((set) => set.reps === first.reps);
    const minReps = Math.min(...details.map((set) => set.reps));
    const maxReps = Math.max(...details.map((set) => set.reps));
    const avgWeight =
      Math.round(
        (details.reduce((sum, set) => sum + set.weight, 0) / details.length) * 10
      ) / 10;
    exercises.push({
      name,
      sets: details.length,
      reps: allSameReps ? String(first.reps) : `${minReps}-${maxReps}`,
      weight: avgWeight,
      setDetails: details,
      ...(exercise.muscle ? { bodyPart: exercise.muscle } : {}),
      ...(exercise.notes?.trim() ? { notes: exercise.notes.trim() } : {}),
      ...(exercise.catalogId ? { catalogId: exercise.catalogId } : {}),
    });
  }

  const now = new Date();
  const local = localDateTime(now);
  const trainerName = input.trainerName?.trim() || trainer.name;
  const duration = Math.max(1, Math.round(input.durationMinutes));
  const training: RecordedTraining = {
    id: `recorded-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    clientId: input.clientId,
    trainerId: input.trainerId,
    ...(input.routineId ? { routineId: input.routineId } : {}),
    trainerName,
    routine: input.routineName.trim(),
    goal: input.goal,
    date: input.date ?? local.dateKey,
    time: input.time ?? local.time,
    duration,
    volume: Math.round(volume),
    calories: Math.round(duration * 8.5),
    exercises,
    recordedAt: now.toISOString(),
  };
  commit([...logs, training]);
  return { ok: true, training };
}

/** Restablece el store en pruebas. */
export function resetRecordedTrainings(): void {
  commit([]);
}
