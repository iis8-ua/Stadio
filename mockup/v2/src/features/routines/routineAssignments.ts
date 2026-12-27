import type { RoutineAssignment } from "../../types";

/**
 * Planificación de rutinas del entrenador por días (en memoria).
 * Cada cliente tiene una rutina asignada a cada fecha concreta.
 */
const list: RoutineAssignment[] = [];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function mondayOf(d: Date): Date {
  const day = (d.getDay() + 6) % 7;
  const out = new Date(d);
  out.setDate(d.getDate() - day);
  out.setHours(12, 0, 0, 0);
  return out;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(d.getDate() + n);
  return out;
}

// Datos de ejemplo: rutinas repartidas en la semana actual y la anterior.
const monday = mondayOf(new Date());
const seed = (
  clientId: string,
  offset: number,
  routineId: string,
  routineName: string,
  completed = false
) => {
  list.push({
    id: `as-${clientId}-${offset}`,
    clientId,
    routineId,
    routineName,
    date: toIso(addDays(monday, offset)),
    completed,
  });
};

seed("c1", 0, "tr-w1", "Pecho + Tríceps", true);
seed("c1", 2, "tr-w3", "Pierna + Core", true);
seed("c1", 4, "tr-w2", "Espalda + Bíceps", false);
seed("c1", -3, "tr-w5", "Full Body", true);

// Carlos Ruiz (emp1)
seed("c2", 1, "tr-w5", "Full Body", true);
seed("c2", 3, "tr-w4", "Push Pull Legs", false);

seed("c4", 0, "tr-w6", "Fuerza 5x5", true);
seed("c4", 2, "tr-w1", "Pecho + Tríceps", true);

// Raúl Ortega (emp7)
seed("c5", 0, "tr-w1", "Pecho + Tríceps", true);
seed("c5", 1, "tr-w5", "Full Body", true);
seed("c5", 2, "tr-w3", "Pierna + Core", true);
seed("c5", 3, "tr-w4", "Push Pull Legs", true);
seed("c5", 4, "tr-w2", "Espalda + Bíceps", false);
seed("c5", 5, "tr-w6", "Fuerza 5x5", false);

seed("c7", 0, "tr-w5", "Full Body", true);
seed("c7", 1, "tr-w1", "Pecho + Tríceps", true);
seed("c7", 2, "tr-w3", "Pierna + Core", true);
seed("c7", 3, "tr-w2", "Espalda + Bíceps", true);
seed("c7", 4, "tr-w4", "Push Pull Legs", false);

seed("c9", 0, "tr-w5", "Full Body", true);
seed("c9", 2, "tr-w3", "Pierna + Core", false);
seed("c9", 4, "tr-w1", "Pecho + Tríceps", false);

seed("c10", 1, "tr-w2", "Espalda + Bíceps", true);
seed("c10", 3, "tr-w6", "Fuerza 5x5", true);
seed("c10", 5, "tr-w4", "Push Pull Legs", true);

export function getScheduleForClient(clientId: string): RoutineAssignment[] {
  return list.filter((a) => a.clientId === clientId).sort((a, b) => a.date.localeCompare(b.date));
}

export function getRoutineForDate(clientId: string, date: string): RoutineAssignment | undefined {
  return list.find((a) => a.clientId === clientId && a.date === date);
}

/** Asigna (o reemplaza) la rutina de un día concreto. */
export function setRoutineForDate(clientId: string, date: string, routineId: string, routineName: string): void {
  const existing = getRoutineForDate(clientId, date);
  if (existing) {
    existing.routineId = routineId;
    existing.routineName = routineName;
    return;
  }
  list.push({ id: `as-${clientId}-${date}`, clientId, routineId, routineName, date, completed: false });
}

export function clearRoutineForDate(clientId: string, date: string): void {
  const idx = list.findIndex((a) => a.clientId === clientId && a.date === date);
  if (idx !== -1) list.splice(idx, 1);
}

/** Rutina activa del cliente: la de hoy, si no la última pasada, si no la próxima. */
export function getClientActiveEntry(clientId: string): RoutineAssignment | undefined {
  const schedule = getScheduleForClient(clientId);
  if (schedule.length === 0) return undefined;
  const today = toIso(new Date());
  const todayEntry = schedule.find((a) => a.date === today);
  if (todayEntry) return todayEntry;
  const past = [...schedule].reverse().find((a) => a.date < today);
  if (past) return past;
  return schedule.find((a) => a.date > today);
}
