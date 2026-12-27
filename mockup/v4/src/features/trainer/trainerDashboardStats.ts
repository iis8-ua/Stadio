import {
  classSessions,
  classTypes,
  dateToKey,
  resolveGymClasses,
} from "../../data/classes";
import { findEmployeeByName } from "../../data/employees";
import type { Employee, GymClass } from "../../types";

export type SessionStatus = "upcoming" | "in_progress" | "finished" | "cancelled";

export interface DashboardSession extends GymClass {
  endTime: string;
  status: SessionStatus;
}

export interface DashboardAttendancePoint {
  label: string;
  current: number;
  previous: number;
}

export interface DashboardClassOccupancy {
  name: string;
  sessions: number;
  attendance: number;
  capacity: number;
  occupancy: number;
}

export interface TrainerDashboardFilters {
  /** Nombre exacto de la clase; vacío o "Todas" para no filtrar. */
  className?: string;
  /** Día concreto en formato YYYY-MM-DD. */
  date?: string;
  /** Hora inicial (HH:MM) de la sesión. */
  fromTime?: string;
  /** Hora final (HH:MM) de la sesión. */
  toTime?: string;
}

export interface TrainerDashboardData {
  todayClasses: DashboardSession[];
  todayCount: number;
  referenceMonthLabel: string;
  previousMonthLabel: string;
  referenceHint: string;
  comparisonHint: string;
  referenceIsCurrentMonth: boolean;
  currentAttendance: number;
  previousAttendance: number;
  attendanceChange: number | null;
  occupancyPct: number | null;
  referenceSessionCount: number;
  previousSessionCount: number;
  dailySeries: DashboardAttendancePoint[];
  weeklySeries: DashboardAttendancePoint[];
  hourlySeries: DashboardAttendancePoint[];
  classOccupancy: DashboardClassOccupancy[];
  availableClasses: string[];
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function monthKey(date: string): string {
  return date.slice(0, 7);
}

function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

function addMinutesToTime(time: string, minutes: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
}

function durationMinutes(duration: string): number {
  return parseInt(duration, 10) || 45;
}

function endTimeOf(gymClass: GymClass): string {
  return addMinutesToTime(gymClass.time, durationMinutes(gymClass.duration));
}

function startMinutesOf(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return 0;
  return hours * 60 + minutes;
}

function timeToMinutes(time?: string): number | null {
  if (!time) return null;
  const [hours, minutes] = time.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

function statusOf(gymClass: GymClass, now: Date): SessionStatus {
  const today = dateToKey(now);
  if (gymClass.date < today) return "finished";
  if (gymClass.date > today) return "upcoming";

  const start = startMinutesOf(gymClass.time);
  const end = start + durationMinutes(gymClass.duration);
  const current = now.getHours() * 60 + now.getMinutes();

  if (current < start) return "upcoming";
  if (current >= end) return "finished";
  return "in_progress";
}

function isFinished(gymClass: GymClass, now: Date): boolean {
  return statusOf(gymClass, now) === "finished";
}

function sumBooked(sessions: GymClass[]): number {
  return sessions.reduce((total, session) => total + Math.min(session.booked, session.capacity), 0);
}

function sumCapacity(sessions: GymClass[]): number {
  return sessions.reduce((total, session) => total + session.capacity, 0);
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  const label = new Date(year, month - 1, 1).toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function monthKeyOffset(key: string, offset: number): string {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(year, month - 1 + offset, 1);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function daysInMonth(key: string): number {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month, 0).getDate();
}

function dateFromKey(dateKey: string): Date | null {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (![year, month, day].every(Number.isFinite)) return null;
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

function shiftDateKey(dateKey: string, days: number): string {
  const date = dateFromKey(dateKey) ?? new Date();
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + days);
  return dateToKey(shifted);
}

function dayLabel(dateKey: string): string {
  const date = dateFromKey(dateKey);
  if (!date) return dateKey;
  const label = date.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function hasClassFilter(filters: TrainerDashboardFilters): boolean {
  return Boolean(filters.className && filters.className !== "Todas");
}

function matchesClassAndTime(
  session: GymClass,
  filters: TrainerDashboardFilters
): boolean {
  if (hasClassFilter(filters) && session.name !== filters.className) return false;

  const start = startMinutesOf(session.time);
  const from = timeToMinutes(filters.fromTime);
  const to = timeToMinutes(filters.toTime);
  if (from !== null && start < from) return false;
  if (to !== null && start > to) return false;
  return true;
}

function filterSuffix(filters: TrainerDashboardFilters): string {
  const parts: string[] = [];
  if (hasClassFilter(filters) && filters.className) parts.push(filters.className);
  if (filters.fromTime || filters.toTime) {
    parts.push(`${filters.fromTime || "00:00"}–${filters.toTime || "23:59"}`);
  }
  return parts.length > 0 ? ` · ${parts.join(" · ")}` : "";
}

/**
 * Calcula los indicadores del dashboard del instructor a partir de las
 * sesiones registradas. Si el mes actual no tiene sesiones impartidas, usa el
 * último mes con datos y lo indica en las etiquetas.
 *
 * Los filtros de clase, día y franja horaria afectan a los indicadores y
 * gráficas de análisis, no al listado operativo de clases de hoy.
 */
export function getTrainerDashboardData(
  trainer: Employee | undefined,
  now: Date = new Date(),
  filters: TrainerDashboardFilters = {}
): TrainerDashboardData {
  const todayKey = dateToKey(now);
  const currentMonthKey = monthKey(todayKey);

  const trainerClasses = resolveGymClasses(classTypes, classSessions).filter(
    (session) => !trainer || findEmployeeByName(session.trainer)?.id === trainer.id
  );

  const todayClasses: DashboardSession[] = trainerClasses
    .filter((session) => session.date === todayKey)
    .map((session) => ({
      ...session,
      endTime: endTimeOf(session),
      status: statusOf(session, now),
    }))
    .sort((a, b) => a.time.localeCompare(b.time));

  const availableClasses = [...new Set(trainerClasses.map((session) => session.name))].sort(
    (a, b) => a.localeCompare(b, "es")
  );

  const filteredByClassAndTime = trainerClasses.filter((session) =>
    matchesClassAndTime(session, filters)
  );
  const finished = filteredByClassAndTime.filter((session) => isFinished(session, now));
  const requestedDate = filters.date?.trim() ?? "";

  let referenceMonthLabel: string;
  let previousMonthLabel: string;
  let referenceHint: string;
  let comparisonHint: string;
  let referenceIsCurrentMonth: boolean;
  let referenceSessions: GymClass[];
  let previousSessions: GymClass[];
  let dailySeries: DashboardAttendancePoint[] = [];
  let weeklySeries: DashboardAttendancePoint[] = [];
  let hourlySeries: DashboardAttendancePoint[] = [];

  if (requestedDate) {
    const previousDate = shiftDateKey(requestedDate, -7);
    referenceIsCurrentMonth = monthKey(requestedDate) === currentMonthKey;
    referenceSessions = finished.filter((session) => session.date === requestedDate);
    previousSessions = finished.filter((session) => session.date === previousDate);
    referenceMonthLabel = dayLabel(requestedDate);
    previousMonthLabel = dayLabel(previousDate);
    referenceHint = `Día seleccionado · ${dayLabel(requestedDate)}${filterSuffix(filters)}`;
    comparisonHint =
      "Se compara el día seleccionado con el mismo día de la semana anterior aplicando los filtros.";

    // En vista de día la gráfica muestra la asistencia por franja horaria.
    hourlySeries = Array.from({ length: 18 }, (_, index) => index + 6).map((hour) => {
      const inHour = (session: GymClass) =>
        Math.floor(startMinutesOf(session.time) / 60) === hour;
      return {
        label: `${pad(hour)}:00`,
        current: sumBooked(referenceSessions.filter(inHour)),
        previous: sumBooked(previousSessions.filter(inHour)),
      };
    });
  } else {
    const monthsWithData = [...new Set(finished.map((session) => monthKey(session.date)))].sort();
    const referenceMonthKey = monthsWithData.includes(currentMonthKey)
      ? currentMonthKey
      : monthsWithData[monthsWithData.length - 1] ?? currentMonthKey;
    referenceIsCurrentMonth = referenceMonthKey === currentMonthKey;
    const referenceCutoffDay = referenceIsCurrentMonth
      ? now.getDate()
      : daysInMonth(referenceMonthKey);

    referenceSessions = finished.filter(
      (session) =>
        monthKey(session.date) === referenceMonthKey &&
        dayOfMonth(session.date) <= referenceCutoffDay
    );

    const previousMonthKey = monthKeyOffset(referenceMonthKey, -1);
    const previousCutoffDay = Math.min(referenceCutoffDay, daysInMonth(previousMonthKey));
    previousSessions = finished.filter(
      (session) =>
        monthKey(session.date) === previousMonthKey &&
        dayOfMonth(session.date) <= previousCutoffDay
    );

    referenceMonthLabel = monthLabel(referenceMonthKey);
    previousMonthLabel = monthLabel(previousMonthKey);
    const baseHint = referenceIsCurrentMonth
      ? `Este mes · ${referenceMonthLabel}`
      : `Último mes con datos · ${referenceMonthLabel}`;
    referenceHint = `${baseHint}${filterSuffix(filters)}`;
    comparisonHint = referenceIsCurrentMonth
      ? "El mes actual se compara con los mismos días transcurridos del mes anterior."
      : "Se muestra el último periodo con datos y su periodo anterior completo.";
    if (hasClassFilter(filters) || filters.fromTime || filters.toTime) {
      comparisonHint += " Los filtros de clase y franja horaria se aplican a ambos periodos.";
    }

    dailySeries = Array.from({ length: referenceCutoffDay }, (_, index) => {
      const day = index + 1;
      return {
        label: String(day),
        current: sumBooked(
          referenceSessions.filter((session) => dayOfMonth(session.date) === day)
        ),
        previous: sumBooked(
          previousSessions.filter((session) => dayOfMonth(session.date) === day)
        ),
      };
    });

    const weekCount = Math.ceil(referenceCutoffDay / 7);
    weeklySeries = Array.from({ length: weekCount }, (_, index) => {
      const start = index * 7 + 1;
      const end = Math.min(referenceCutoffDay, start + 6);
      const inWeek = (session: GymClass) => {
        const day = dayOfMonth(session.date);
        return day >= start && day <= end;
      };
      return {
        label: `Sem ${index + 1}`,
        current: sumBooked(referenceSessions.filter(inWeek)),
        previous: sumBooked(previousSessions.filter(inWeek)),
      };
    });
  }

  const currentAttendance = sumBooked(referenceSessions);
  const previousAttendance = sumBooked(previousSessions);
  const attendanceChange =
    previousAttendance > 0
      ? Math.round(((currentAttendance - previousAttendance) / previousAttendance) * 1000) / 10
      : null;

  const referenceCapacity = sumCapacity(referenceSessions);
  const occupancyPct =
    referenceCapacity > 0
      ? Math.round((currentAttendance / referenceCapacity) * 100)
      : null;

  const byClass = new Map<string, { sessions: number; attendance: number; capacity: number }>();
  for (const session of referenceSessions) {
    const entry = byClass.get(session.name) ?? { sessions: 0, attendance: 0, capacity: 0 };
    entry.sessions += 1;
    entry.attendance += Math.min(session.booked, session.capacity);
    entry.capacity += session.capacity;
    byClass.set(session.name, entry);
  }

  const classOccupancy: DashboardClassOccupancy[] = [...byClass.entries()]
    .filter(([, value]) => value.capacity > 0)
    .map(([name, value]) => ({
      name,
      sessions: value.sessions,
      attendance: value.attendance,
      capacity: value.capacity,
      occupancy: Math.round((value.attendance / value.capacity) * 100),
    }))
    .sort((a, b) => b.occupancy - a.occupancy);

  return {
    todayClasses,
    todayCount: todayClasses.length,
    referenceMonthLabel,
    previousMonthLabel,
    referenceHint,
    comparisonHint,
    referenceIsCurrentMonth,
    currentAttendance,
    previousAttendance,
    attendanceChange,
    occupancyPct,
    referenceSessionCount: referenceSessions.length,
    previousSessionCount: previousSessions.length,
    dailySeries,
    weeklySeries,
    hourlySeries,
    classOccupancy,
    availableClasses,
  };
}
