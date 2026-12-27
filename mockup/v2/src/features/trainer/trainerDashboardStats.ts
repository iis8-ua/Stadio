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

export interface TrainerDashboardData {
  todayClasses: DashboardSession[];
  todayCount: number;
  referenceMonthLabel: string;
  previousMonthLabel: string;
  referenceHint: string;
  referenceIsCurrentMonth: boolean;
  currentAttendance: number;
  previousAttendance: number;
  attendanceChange: number | null;
  occupancyPct: number | null;
  referenceSessionCount: number;
  previousSessionCount: number;
  dailySeries: DashboardAttendancePoint[];
  weeklySeries: DashboardAttendancePoint[];
  classOccupancy: DashboardClassOccupancy[];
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

function statusOf(gymClass: GymClass, now: Date): SessionStatus {
  const today = dateToKey(now);
  if (gymClass.date < today) return "finished";
  if (gymClass.date > today) return "upcoming";

  const [hours, minutes] = gymClass.time.split(":").map(Number);
  const start = hours * 60 + minutes;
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

/**
 * Calcula los indicadores del dashboard del instructor a partir de las
 * sesiones registradas. Si el mes actual no tiene sesiones impartidas, usa el
 * último mes con datos y lo indica en las etiquetas.
 */
export function getTrainerDashboardData(
  trainer: Employee | undefined,
  now: Date = new Date()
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

  const finished = trainerClasses.filter((session) => isFinished(session, now));
  const monthsWithData = [...new Set(finished.map((session) => monthKey(session.date)))].sort();
  const referenceMonthKey = monthsWithData.includes(currentMonthKey)
    ? currentMonthKey
    : monthsWithData[monthsWithData.length - 1] ?? currentMonthKey;
  const referenceIsCurrentMonth = referenceMonthKey === currentMonthKey;
  const referenceCutoffDay = referenceIsCurrentMonth
    ? now.getDate()
    : daysInMonth(referenceMonthKey);

  const referenceSessions = finished.filter(
    (session) =>
      monthKey(session.date) === referenceMonthKey &&
      dayOfMonth(session.date) <= referenceCutoffDay
  );

  const previousMonthKey = monthKeyOffset(referenceMonthKey, -1);
  const previousCutoffDay = Math.min(referenceCutoffDay, daysInMonth(previousMonthKey));
  const previousSessions = finished.filter(
    (session) =>
      monthKey(session.date) === previousMonthKey &&
      dayOfMonth(session.date) <= previousCutoffDay
  );

  const currentAttendance = sumBooked(referenceSessions);
  const previousAttendance = sumBooked(previousSessions);
  const attendanceChange =
    previousAttendance > 0
      ? Math.round(((currentAttendance - previousAttendance) / previousAttendance) * 1000) / 10
      : null;

  const referenceCapacity = sumCapacity(referenceSessions);
  const occupancyPct =
    referenceCapacity > 0
      ? Math.round((sumBooked(referenceSessions) / referenceCapacity) * 100)
      : null;

  const referenceMonthLabel = monthLabel(referenceMonthKey);
  const previousMonthLabel = monthLabel(previousMonthKey);
  const referenceHint = referenceIsCurrentMonth
    ? `Este mes · ${referenceMonthLabel}`
    : `Último mes con datos · ${referenceMonthLabel}`;

  const dailySeries: DashboardAttendancePoint[] = Array.from(
    { length: referenceCutoffDay },
    (_, index) => {
      const day = index + 1;
      return {
        label: String(day),
        current: sumBooked(referenceSessions.filter((session) => dayOfMonth(session.date) === day)),
        previous: sumBooked(previousSessions.filter((session) => dayOfMonth(session.date) === day)),
      };
    }
  );

  const weekCount = Math.ceil(referenceCutoffDay / 7);
  const weeklySeries: DashboardAttendancePoint[] = Array.from({ length: weekCount }, (_, index) => {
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
    referenceIsCurrentMonth,
    currentAttendance,
    previousAttendance,
    attendanceChange,
    occupancyPct,
    referenceSessionCount: referenceSessions.length,
    previousSessionCount: previousSessions.length,
    dailySeries,
    weeklySeries,
    classOccupancy,
  };
}
