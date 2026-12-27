import type { SportSession, SportsReservation } from "../../types";
import { combineLocalDateTime } from "../../utils/date";
import {
  getSessionOccupancy,
  getSessionReservations,
} from "./sportsMonitorData";
import { getUniqueReservationsForSessions } from "./sportsMonitorAnalysis";
import {
  getAttendanceSummary,
  type SportsAttendanceRecord,
  type SportsAttendanceSummary,
} from "./sportsAttendance";

export type DashboardSessionStatus = "scheduled" | "in_progress" | "finished";

export interface DashboardSessionInfo {
  session: SportSession;
  status: DashboardSessionStatus;
  reservations: SportsReservation[];
  booked: number;
  missingCourt: boolean;
  attendance: SportsAttendanceSummary;
}

export interface DashboardAttentionItem {
  id: string;
  type: "missing_court" | "pending_attendance";
  title: string;
  detail: string;
  session: SportSession;
  actionLabel: string;
}

export interface DashboardWeekSummary {
  classesTaught: number;
  confirmedReservations: number;
  attendanceRegistered: number;
  attendancePct: number | null;
}

function isMissingCourt(session: SportSession): boolean {
  return !session.court || session.court.trim() === "" || session.court === "Por asignar";
}

export function buildDashboardSessions(
  sessions: SportSession[],
  reservations: SportsReservation[],
  attendanceRecords: SportsAttendanceRecord[],
  now: Date = new Date()
): DashboardSessionInfo[] {
  return sessions
    .map((session) => {
      const occupancy = getSessionOccupancy(session, reservations, now);
      return {
        session,
        status:
          occupancy.timeStatus === "upcoming"
            ? "scheduled" as const
            : occupancy.timeStatus,
        reservations: getSessionReservations(session.id, reservations),
        booked: occupancy.booked,
        missingCourt: isMissingCourt(session),
        attendance: getAttendanceSummary(
          session.id,
          occupancy.reservations,
          attendanceRecords
        ),
      };
    })
    .sort(
      (a, b) =>
        a.session.date.localeCompare(b.session.date) ||
        a.session.start.localeCompare(b.session.start)
    );
}

export function getTodaySessions(
  sessions: DashboardSessionInfo[],
  todayKey: string
): DashboardSessionInfo[] {
  return sessions.filter((info) => info.session.date === todayKey);
}

export function getNextSession(
  todaySessions: DashboardSessionInfo[],
  now: Date = new Date()
): DashboardSessionInfo | null {
  return (
    todaySessions.find(
      (info) =>
        combineLocalDateTime(info.session.date, info.session.end).getTime() >=
        now.getTime()
    ) ?? null
  );
}

export function getTodayReservationCount(
  todaySessions: DashboardSessionInfo[],
  reservations: SportsReservation[]
): number {
  return getUniqueReservationsForSessions(
    todaySessions.map((info) => info.session),
    reservations
  ).length;
}

export function getDashboardAttentionItems(
  weekSessions: DashboardSessionInfo[],
  now: Date = new Date()
): DashboardAttentionItem[] {
  const items: DashboardAttentionItem[] = [];

  for (const info of weekSessions) {
    const end = combineLocalDateTime(info.session.date, info.session.end);
    if (info.missingCourt && end.getTime() >= now.getTime()) {
      items.push({
        id: `court-${info.session.id}`,
        type: "missing_court",
        title: "Instalación sin asignar",
        detail: "La clase todavía no tiene pista asignada.",
        session: info.session,
        actionLabel: "Ver clase",
      });
    }
  }

  for (const info of weekSessions) {
    if (info.status === "scheduled" || info.attendance.pending === 0) continue;
    items.push({
      id: `attendance-${info.session.id}`,
      type: "pending_attendance",
      title: "Asistencia pendiente",
      detail: `${info.attendance.pending} ${
        info.attendance.pending === 1
          ? "participante sin registrar"
          : "participantes sin registrar"
      }.`,
      session: info.session,
      actionLabel: "Pasar lista",
    });
  }

  return items;
}

export function getDashboardWeekSummary(
  weekSessions: DashboardSessionInfo[],
  reservations: SportsReservation[],
  attendanceRecords: SportsAttendanceRecord[],
  now: Date = new Date()
): DashboardWeekSummary {
  const sessionIds = new Set(weekSessions.map((info) => info.session.id));
  const classesTaught = weekSessions.filter((info) => {
    const end = combineLocalDateTime(info.session.date, info.session.end);
    return end.getTime() <= now.getTime();
  }).length;
  const confirmedReservations = getUniqueReservationsForSessions(
    weekSessions.map((info) => info.session),
    reservations
  ).length;

  const weekRecords = attendanceRecords.filter(
    (record) =>
      sessionIds.has(record.sessionId) &&
      (record.status === "attended" || record.status === "absent")
  );
  const attended = weekRecords.filter((record) => record.status === "attended").length;
  const registered = weekRecords.length;

  return {
    classesTaught,
    confirmedReservations,
    attendanceRegistered: registered,
    attendancePct: registered > 0 ? Math.round((attended / registered) * 100) : null,
  };
}
