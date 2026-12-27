import { useSyncExternalStore } from "react";
import type {
  Employee,
  PersonalTrainingServiceType,
  PersonalTrainingSession,
} from "../../types";
import {
  findEmployeeByName,
  getPersonalTrainers,
  getShiftForDate,
} from "../../data/employees";
import { classSessions, classTypes, resolveGymClasses } from "../../data/classes";
import { getScheduleForDate } from "../schedule/trainerSchedule";
import { findClientById } from "../clients/clientsStore";
import { formatDateShort } from "../../utils/date";
import { addStaffNotification } from "../notifications/staffNotifications";
import {
  addClientNotification,
  type ClientNotification,
} from "../notifications/clientNotifications";

export type PersonalServiceKind = "personal" | "checkup";

export interface PersonalServiceConfig {
  id: PersonalServiceKind;
  type: PersonalTrainingServiceType;
  label: string;
  shortDescription: string;
  durationMinutes: number;
  includedInQuota: boolean;
  price: number;
}

export const PERSONAL_SERVICES: Record<PersonalServiceKind, PersonalServiceConfig> = {
  personal: {
    id: "personal",
    type: "personal_training",
    label: "Entrenamiento personal",
    shortDescription:
      "Sesión de 60 minutos con un entrenador personal",
    durationMinutes: 60,
    includedInQuota: true,
    price: 0,
  },
  checkup: {
    id: "checkup",
    type: "checkup",
    label: "Check-up",
    shortDescription:
      "Valoración Technogym de 30 minutos con un entrenador.",
    durationMinutes: 30,
    includedInQuota: false,
    price: 12,
  },
};

const STORAGE_KEY = "stadio.personalTrainingSessions.v1";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${pad(hours)}:${pad(minutes)}`;
}

function isSlotInPast(dateKey: string, start: string, now: Date): boolean {
  const slotDate = new Date(`${dateKey}T${start}:00`);
  return Number.isNaN(slotDate.getTime()) || slotDate.getTime() <= now.getTime();
}

function normalizeSession(value: unknown): PersonalTrainingSession | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<PersonalTrainingSession>;
  const valid =
    typeof raw.id === "string" &&
    typeof raw.clientId === "string" &&
    typeof raw.trainerId === "string" &&
    typeof raw.trainerName === "string" &&
    (raw.serviceType === "personal_training" || raw.serviceType === "checkup") &&
    typeof raw.date === "string" &&
    typeof raw.start === "string" &&
    typeof raw.end === "string" &&
    typeof raw.durationMinutes === "number" &&
    typeof raw.createdAt === "string";
  if (!valid) return null;
  const status =
    raw.status === "pending" || raw.status === "confirmed" || raw.status === "rejected"
      ? raw.status
      : "confirmed";
  return {
    ...(raw as PersonalTrainingSession),
    status,
    rejectionReason:
      typeof raw.rejectionReason === "string" && raw.rejectionReason.trim()
        ? raw.rejectionReason.trim()
        : undefined,
    respondedAt: typeof raw.respondedAt === "string" ? raw.respondedAt : undefined,
  };
}

function read(): PersonalTrainingSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeSession)
      .filter((session): session is PersonalTrainingSession => session !== null);
  } catch {
    return [];
  }
}

let sessions: PersonalTrainingSession[] = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: PersonalTrainingSession[]): void {
  sessions = next;
  persist();
  emit();
}

export function subscribePersonalTrainingSessions(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPersonalTrainingSessions(): PersonalTrainingSession[] {
  return sessions;
}

export function usePersonalTrainingSessions(): PersonalTrainingSession[] {
  return useSyncExternalStore(
    subscribePersonalTrainingSessions,
    getPersonalTrainingSessions,
    getPersonalTrainingSessions
  );
}

export function isTrainerOnVacation(employee: Employee, dateKey: string): boolean {
  return (employee.vacations ?? []).some(
    (vacation) =>
      Boolean(vacation.start) &&
      Boolean(vacation.end) &&
      dateKey >= vacation.start &&
      dateKey <= vacation.end
  );
}

/** Horario laboral del entrenador para una fecha concreta (sin vacaciones). */
export function getTrainerWorkingWindow(
  employee: Employee,
  dateKey: string
): { from: string; to: string } | null {
  if (employee.status !== "Activo") return null;
  if (isTrainerOnVacation(employee, dateKey)) return null;

  const shift = getShiftForDate(employee, dateKey);
  if (shift) return shift;

  const schedule = (employee.schedule ?? "").trim();
  if (/\d{2}:\d{2}\s*-\s*\d{2}:\d{2}/.test(schedule)) {
    // Tiene rango horario, pero este día de la semana no le corresponde.
    return null;
  }
  const weekday = (new Date(`${dateKey}T12:00:00`).getDay() + 6) % 7;
  return weekday < 5 ? { from: "09:00", to: "20:00" } : null;
}

interface BusyInterval {
  start: number;
  end: number;
}

function busyIntervalsForTrainer(
  employee: Employee,
  dateKey: string,
  currentSessions: PersonalTrainingSession[]
): BusyInterval[] {
  const intervals: BusyInterval[] = [];

  for (const entry of getScheduleForDate(dateKey, employee.id)) {
    intervals.push({
      start: timeToMinutes(entry.start),
      end: timeToMinutes(entry.end),
    });
  }

  const gymClasses = resolveGymClasses(classTypes, classSessions).filter(
    (session) =>
      session.date === dateKey && findEmployeeByName(session.trainer)?.id === employee.id
  );
  for (const gymClass of gymClasses) {
    const duration = parseInt(gymClass.duration, 10) || 45;
    const start = timeToMinutes(gymClass.time);
    intervals.push({ start, end: start + duration });
  }

  for (const session of currentSessions) {
    if (
      session.trainerId === employee.id &&
      session.date === dateKey &&
      session.status !== "rejected"
    ) {
      intervals.push({
        start: timeToMinutes(session.start),
        end: timeToMinutes(session.end),
      });
    }
  }

  return intervals;
}

function overlapsAny(start: number, end: number, intervals: BusyInterval[]): boolean {
  return intervals.some((interval) => start < interval.end && interval.start < end);
}

export interface TrainerDaySlot {
  start: string;
  end: string;
  available: boolean;
}

/** Franjas del día de un entrenador para el servicio indicado (60 o 30 min). */
export function getTrainerDaySlots(
  employee: Employee,
  dateKey: string,
  service: PersonalServiceKind,
  currentSessions: PersonalTrainingSession[] = sessions,
  now: Date = new Date()
): TrainerDaySlot[] {
  const config = PERSONAL_SERVICES[service];
  const window = getTrainerWorkingWindow(employee, dateKey);
  if (!window) return [];

  const duration = config.durationMinutes;
  const from = timeToMinutes(window.from);
  const to = timeToMinutes(window.to);
  const busy = busyIntervalsForTrainer(employee, dateKey, currentSessions);
  const slots: TrainerDaySlot[] = [];

  for (let cursor = from; cursor + duration <= to; cursor += duration) {
    const start = minutesToTime(cursor);
    const end = minutesToTime(cursor + duration);
    const past = isSlotInPast(dateKey, start, now);
    const occupied = overlapsAny(cursor, cursor + duration, busy);
    slots.push({ start, end, available: !past && !occupied });
  }

  return slots;
}

/** Entrenadores libres para una hora concreta y un servicio. */
export function getAvailableTrainersForSlot(
  employees: Employee[],
  dateKey: string,
  start: string,
  service: PersonalServiceKind,
  currentSessions: PersonalTrainingSession[] = sessions,
  now: Date = new Date()
): Employee[] {
  const config = PERSONAL_SERVICES[service];
  const slotStart = timeToMinutes(start);
  const slotEnd = slotStart + config.durationMinutes;

  return employees.filter((employee) => {
    if (employee.status !== "Activo" || !employee.roles.includes("personal")) return false;
    const window = getTrainerWorkingWindow(employee, dateKey);
    if (!window) return false;
    if (slotStart < timeToMinutes(window.from) || slotEnd > timeToMinutes(window.to)) {
      return false;
    }
    if (isSlotInPast(dateKey, start, now)) return false;
    const busy = busyIntervalsForTrainer(employee, dateKey, currentSessions);
    return !overlapsAny(slotStart, slotEnd, busy);
  });
}

export interface DayHourOption {
  start: string;
  end: string;
  availableTrainerIds: string[];
}

/** Horas del día disponibles en la unión de horarios de los entrenadores. */
export function getDayHourOptions(
  employees: Employee[],
  dateKey: string,
  service: PersonalServiceKind,
  currentSessions: PersonalTrainingSession[] = sessions,
  now: Date = new Date()
): DayHourOption[] {
  const config = PERSONAL_SERVICES[service];
  const starts = new Set<number>();

  for (const employee of employees) {
    if (employee.status !== "Activo" || !employee.roles.includes("personal")) continue;
    const slots = getTrainerDaySlots(employee, dateKey, service, currentSessions, now);
    for (const slot of slots) starts.add(timeToMinutes(slot.start));
  }

  return [...starts]
    .sort((a, b) => a - b)
    .map((cursor) => {
      const start = minutesToTime(cursor);
      const end = minutesToTime(cursor + config.durationMinutes);
      const trainers = getAvailableTrainersForSlot(
        employees,
        dateKey,
        start,
        service,
        currentSessions,
        now
      );
      return { start, end, availableTrainerIds: trainers.map((trainer) => trainer.id) };
    });
}

export type CreatePersonalSessionResult =
  | { ok: true; session: PersonalTrainingSession }
  | { ok: false; message: string };

export function createPersonalTrainingSession(input: {
  clientId: string;
  trainerId: string;
  date: string;
  start: string;
  service: PersonalServiceKind;
  now?: Date;
}): CreatePersonalSessionResult {
  const { clientId, trainerId, date, start, service } = input;
  const now = input.now ?? new Date();
  const config = PERSONAL_SERVICES[service];

  const trainer = getPersonalTrainers().find((employee) => employee.id === trainerId);
  if (!trainer) {
    return { ok: false, message: "El entrenador seleccionado no está disponible." };
  }
  const client = findClientById(clientId);
  if (client && client.status !== "active") {
    return { ok: false, message: "Tu cuenta de cliente está desactivada." };
  }

  const slots = getTrainerDaySlots(trainer, date, service, sessions, now);
  const slot = slots.find((item) => item.start === start);
  if (!slot) {
    return {
      ok: false,
      message: "La hora seleccionada no está dentro del horario del entrenador.",
    };
  }
  if (!slot.available) {
    return { ok: false, message: "La hora seleccionada ya no está disponible." };
  }

  const slotStart = timeToMinutes(start);
  const slotEnd = slotStart + config.durationMinutes;
  const clientOverlap = sessions.some(
    (session) =>
      session.clientId === clientId &&
      session.date === date &&
      session.status !== "rejected" &&
      slotStart < timeToMinutes(session.end) &&
      timeToMinutes(session.start) < slotEnd
  );
  if (clientOverlap) {
    return { ok: false, message: "Ya tienes otra sesión reservada a esa hora." };
  }

  const session: PersonalTrainingSession = {
    id: `pt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    clientId,
    trainerId: trainer.id,
    trainerName: trainer.name,
    serviceType: config.type,
    date,
    start,
    end: slot.end,
    durationMinutes: config.durationMinutes,
    createdAt: new Date().toISOString(),
    status: "pending",
  };

  commit([session, ...sessions]);

  const clientName = client?.name ?? "Cliente";
  const serviceLabel = service === "checkup" ? "check-up" : "entrenamiento personal";
  addStaffNotification({
    employeeId: trainer.id,
    kind: service === "checkup" ? "checkup_session" : "personal_session",
    title:
      service === "checkup"
        ? `Nueva solicitud de check-up: ${clientName}`
        : `Nueva solicitud de entrenamiento personal: ${clientName}`,
    description: `${clientName} · ${formatDateShort(date)} · ${start}–${slot.end}`,
    detail: `${clientName} ha solicitado un ${serviceLabel} de ${config.durationMinutes} minutos el ${formatDateShort(date)} de ${start} a ${slot.end}. Pendiente de tu confirmación.`,
    type: "warning",
  });

  return { ok: true, session };
}

export type RespondPersonalSessionResult =
  | { ok: true; session: PersonalTrainingSession; notification: ClientNotification }
  | { ok: false; message: string };

function respondPersonalTrainingSession(input: {
  sessionId: string;
  trainerId: string;
  status: "confirmed" | "rejected";
  rejectionReason?: string;
}): RespondPersonalSessionResult {
  const { sessionId, trainerId, status, rejectionReason } = input;
  const session = sessions.find((item) => item.id === sessionId);
  if (!session) {
    return { ok: false, message: "No se ha encontrado la solicitud." };
  }
  if (session.trainerId !== trainerId) {
    return {
      ok: false,
      message: "No puedes responder una solicitud asignada a otro entrenador.",
    };
  }
  const currentStatus = session.status ?? "confirmed";
  if (currentStatus !== "pending") {
    return { ok: false, message: "Esta solicitud ya ha sido respondida." };
  }

  const reason = rejectionReason?.trim();
  const updated: PersonalTrainingSession = {
    ...session,
    status,
    rejectionReason: status === "rejected" && reason ? reason : undefined,
    respondedAt: new Date().toISOString(),
  };
  commit(sessions.map((item) => (item.id === session.id ? updated : item)));

  const serviceLabel = session.serviceType === "checkup" ? "check-up" : "entrenamiento personal";
  const dateLabel = formatDateShort(session.date);
  const notification = addClientNotification({
    ownerId: session.clientId,
    kind: "personal_training_status",
    title:
      status === "confirmed"
        ? `Tu ${serviceLabel} ha sido confirmado`
        : `Tu ${serviceLabel} ha sido rechazado`,
    description: `${session.trainerName} · ${dateLabel} · ${session.start}–${session.end}`,
    detail:
      status === "confirmed"
        ? `${session.trainerName} ha confirmado tu ${serviceLabel} del ${dateLabel} de ${session.start} a ${session.end}.`
        : `${session.trainerName} no podrá realizar tu ${serviceLabel} del ${dateLabel} de ${session.start} a ${session.end}.${
            updated.rejectionReason ? ` Motivo: ${updated.rejectionReason}.` : ""
          } Puedes solicitar otro horario.`,
    type: status === "confirmed" ? "success" : "error",
  });

  return { ok: true, session: updated, notification };
}

export function confirmPersonalTrainingSession(
  sessionId: string,
  trainerId: string
): RespondPersonalSessionResult {
  return respondPersonalTrainingSession({ sessionId, trainerId, status: "confirmed" });
}

export function rejectPersonalTrainingSession(
  sessionId: string,
  trainerId: string,
  rejectionReason?: string
): RespondPersonalSessionResult {
  return respondPersonalTrainingSession({
    sessionId,
    trainerId,
    status: "rejected",
    rejectionReason,
  });
}
