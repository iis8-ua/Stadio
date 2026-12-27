import { classSessions, classTypes } from "../../data/classes";
import { findEmployeeByName } from "../../data/employees";
import type { Employee } from "../../types";

export interface TrainerClassStats {
  /** Clases colectivas distintas asignadas al instructor. */
  assignedClassCount: number;
  /** Sesiones asignadas que todavía no han comenzado. */
  upcomingSessionCount: number;
  /** Sesiones de clase en la semana de referencia. */
  weekSessionCount: number;
  /** Periodo de la semana mostrada (actual o último con datos). */
  weekHint: string;
  /** Sesiones ya impartidas en el mes de referencia. */
  monthTaughtCount: number;
  /** Periodo del mes mostrado (actual o último con datos). */
  monthHint: string;
  /** Ocupación media de las sesiones impartidas, o null si no hay reservas. */
  occupancyPct: number | null;
  occupancyHint: string;
}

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

function dayMonth(d: Date): string {
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function weekLabel(start: Date, end: Date): string {
  return `${dayMonth(start)} – ${dayMonth(end)} de ${end.getFullYear()}`;
}

function monthLabel(date: Date): string {
  return capitalize(date.toLocaleDateString("es-ES", { month: "long", year: "numeric" }));
}

function isPastSession(date: string, time: string, now: Date): boolean {
  const value = new Date(`${date}T${time}:00`).getTime();
  return Number.isFinite(value) && value < now.getTime();
}

function latestSessionDate(sessions: { date: string }[]): string | null {
  if (sessions.length === 0) return null;
  return sessions.reduce((latest, session) => (session.date > latest ? session.date : latest), sessions[0].date);
}

/**
 * Calcula los indicadores del perfil del instructor a partir de las sesiones
 * registradas. Si el periodo actual no tiene datos, usa el último periodo con
 * datos y lo indica explícitamente en la etiqueta.
 */
export function getTrainerClassStats(trainer: Employee | undefined, now: Date = new Date()): TrainerClassStats {
  if (!trainer) {
    return {
      assignedClassCount: 0,
      upcomingSessionCount: 0,
      weekSessionCount: 0,
      weekHint: "Sin datos",
      monthTaughtCount: 0,
      monthHint: "Sin datos",
      occupancyPct: null,
      occupancyHint: "Sin datos",
    };
  }

  const assignedClassCount = classTypes.filter((type) => trainer.classIds.includes(type.id)).length;
  const mySessions = classSessions.filter((session) => findEmployeeByName(session.trainer)?.id === trainer.id);
  const upcomingSessionCount = mySessions.filter(
    (session) => !isPastSession(session.date, session.time, now)
  ).length;

  let weekStart = mondayOf(now);
  let weekEnd = addDays(weekStart, 6);
  let weekSessions = mySessions.filter(
    (session) => session.date >= toIso(weekStart) && session.date <= toIso(weekEnd)
  );
  let weekFallback = false;

  if (weekSessions.length === 0) {
    const latest = latestSessionDate(mySessions);
    if (latest) {
      const latestDate = new Date(`${latest}T12:00:00`);
      weekStart = mondayOf(latestDate);
      weekEnd = addDays(weekStart, 6);
      weekSessions = mySessions.filter(
        (session) => session.date >= toIso(weekStart) && session.date <= toIso(weekEnd)
      );
      weekFallback = true;
    }
  }

  const weekHint =
    weekSessions.length === 0
      ? "Sin sesiones registradas"
      : `${weekFallback ? "Última semana con datos" : "Esta semana"} · ${weekLabel(weekStart, weekEnd)}`;

  let monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  let monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  let monthSessions = mySessions.filter(
    (session) => session.date >= toIso(monthStart) && session.date <= toIso(monthEnd)
  );
  let monthFallback = false;

  if (monthSessions.length === 0) {
    const latest = latestSessionDate(mySessions);
    if (latest) {
      const latestDate = new Date(`${latest}T12:00:00`);
      monthStart = new Date(latestDate.getFullYear(), latestDate.getMonth(), 1);
      monthEnd = new Date(latestDate.getFullYear(), latestDate.getMonth() + 1, 0);
      monthSessions = mySessions.filter(
        (session) => session.date >= toIso(monthStart) && session.date <= toIso(monthEnd)
      );
      monthFallback = true;
    }
  }

  const taught = monthSessions.filter((session) => isPastSession(session.date, session.time, now));
  const totalCapacity = taught.reduce((total, session) => total + session.capacity, 0);
  const totalBooked = taught.reduce(
    (total, session) => total + Math.min(session.booked, session.capacity),
    0
  );
  const occupancyPct = totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : null;
  const monthPeriod = monthLabel(monthStart);

  return {
    assignedClassCount,
    upcomingSessionCount,
    weekSessionCount: weekSessions.length,
    weekHint,
    monthTaughtCount: taught.length,
    monthHint:
      taught.length === 0
        ? "Sin sesiones impartidas en el periodo"
        : `${monthFallback ? "Último mes con datos" : "Este mes"} · ${monthPeriod}`,
    occupancyPct,
    occupancyHint:
      occupancyPct === null ? "Sin datos de reservas" : `Sesiones impartidas · ${monthPeriod}`,
  };
}
