import type { Employee, GymClass, SportSession, VacationPeriod } from "../../types";
import { findEmployeeByName, getShiftForDate } from "../../data/employees";
import type { AdminScheduleActivity } from "./adminScheduleStore";
import type { ScheduleEntry } from "./trainerSchedule";

export type UnifiedActivityType = "class" | "personal" | "sport" | "internal" | "meeting" | "other";
export type ScheduleSource = "classes" | "sports" | "personal" | "schedule";

export interface UnifiedScheduleActivity {
  id: string;
  sourceId: string;
  source: ScheduleSource;
  title: string;
  type: UnifiedActivityType;
  employeeIds: string[];
  date: string;
  start: string;
  end: string;
  location: string;
  description?: string;
  observations?: string;
  editable: boolean;
  href?: string;
}

export interface ScheduleConflict {
  id: string;
  type: "overlap" | "vacation" | "outside-shift" | "location";
  employeeId: string;
  activityIds: string[];
  date: string;
  message: string;
}

export interface EmployeeScheduleState {
  employee: Employee;
  activities: UnifiedScheduleActivity[];
  vacationDates: string[];
  conflicts: ScheduleConflict[];
  availability: "available" | "vacation" | "conflict";
}

export type ScheduleActivityStatus = "scheduled" | "live" | "finished";

export function scheduleActivityStatus(activity: UnifiedScheduleActivity, now = new Date()): ScheduleActivityStatus {
  const start = new Date(`${activity.date}T${activity.start}:00`);
  const end = new Date(`${activity.date}T${activity.end}:00`);
  if (now < start) return "scheduled";
  if (now <= end) return "live";
  return "finished";
}

export const ACTIVITY_TYPE_LABEL: Record<UnifiedActivityType, string> = {
  class: "Clase colectiva",
  personal: "Entrenamiento personal",
  sport: "Deporte",
  internal: "Tarea interna",
  meeting: "Reunión",
  other: "Otra actividad",
};

export const ACTIVITY_TYPE_COLOR: Record<UnifiedActivityType, string> = {
  class: "bg-stadio-red text-white",
  personal: "bg-blue-600 text-white",
  sport: "bg-emerald-600 text-white",
  internal: "bg-gray-600 text-white",
  meeting: "bg-purple-600 text-white",
  other: "bg-orange-500 text-white",
};

export function toWeekStart(date = new Date()): Date {
  const value = new Date(date);
  const day = (value.getDay() + 6) % 7;
  value.setDate(value.getDate() - day);
  value.setHours(12, 0, 0, 0);
  return value;
}

export function addDays(date: Date, days: number): Date {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isDateInPeriod(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function isDateInVacation(date: string, vacations: VacationPeriod[]): boolean {
  return vacations.some((vacation) => date >= vacation.start && date <= vacation.end);
}

export function activitiesOverlap(a: UnifiedScheduleActivity, b: UnifiedScheduleActivity): boolean {
  return a.date === b.date && a.start < b.end && b.start < a.end;
}

function classActivity(gymClass: GymClass): UnifiedScheduleActivity {
  const employee = findEmployeeByName(gymClass.trainer);
  const duration = Number.parseInt(gymClass.duration, 10) || 60;
  const [hour, minute] = gymClass.time.split(":").map(Number);
  const endMinutes = hour * 60 + minute + duration;
  return {
    id: `class-${gymClass.id}`,
    sourceId: gymClass.id,
    source: "classes",
    title: gymClass.name,
    type: "class",
    employeeIds: employee ? [employee.id] : [],
    date: gymClass.date,
    start: gymClass.time,
    end: `${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`,
    location: gymClass.room,
    description: gymClass.description,
    editable: false,
    href: "/admin/classes",
  };
}

export function buildUnifiedActivities(
  gymClasses: GymClass[],
  sportSessions: SportSession[],
  personalEntries: ScheduleEntry[],
  adminActivities: AdminScheduleActivity[]
): UnifiedScheduleActivity[] {
  const classes = gymClasses
    .filter((gymClass) => !(gymClass as GymClass & { cancelled?: boolean }).cancelled)
    .map(classActivity);
  const sports = sportSessions.flatMap((session) => {
    if (!session.monitorId || (session as SportSession & { cancelled?: boolean }).cancelled) return [];
    return [{
      id: `sport-${session.id}`,
      sourceId: session.id,
      source: "sports" as const,
      title: `${session.sport === "padel" ? "Pádel" : "Tenis"} · ${session.category}`,
      type: "sport" as const,
      employeeIds: [session.monitorId],
      date: session.date,
      start: session.start,
      end: session.end,
      location: session.court,
      description: `${session.level} · ${session.durationMinutes} min`,
      editable: false,
      href: "/admin/sports",
    }];
  });
  const personal = personalEntries.flatMap((entry) => {
    if (!entry.employeeId) return [];
    return [{
      id: `personal-${entry.id}`,
      sourceId: entry.id,
      source: "personal" as const,
      title: entry.title,
      type: "personal" as const,
      employeeIds: [entry.employeeId],
      date: entry.date,
      start: entry.start,
      end: entry.end,
      location: entry.room,
      editable: false,
      href: "/admin/employees",
    }];
  });
  const internal = adminActivities.map((activity) => ({
    id: `schedule-${activity.id}`,
    sourceId: activity.id,
    source: "schedule" as const,
    title: activity.title,
    type: activity.type,
    employeeIds: activity.employeeIds,
    date: activity.date,
    start: activity.start,
    end: activity.end,
    location: activity.location,
    description: activity.description,
    observations: activity.observations,
    editable: true,
  }));
  return [...classes, ...sports, ...personal, ...internal];
}

export function getEmployeeAvailability(
  employees: Employee[],
  activities: UnifiedScheduleActivity[],
  dateFrom: string,
  dateTo: string
): EmployeeScheduleState[] {
  return employees.map((employee) => {
    const employeeActivities = activities.filter(
      (activity) => activity.employeeIds.includes(employee.id) && isDateInPeriod(activity.date, dateFrom, dateTo)
    );
    const vacations = employee.vacations.filter(
      (vacation) => vacation.start <= dateTo && vacation.end >= dateFrom
    );
    const conflicts: ScheduleConflict[] = [];

    for (let index = 0; index < employeeActivities.length; index += 1) {
      const activity = employeeActivities[index];
      if (isDateInVacation(activity.date, employee.vacations)) {
        conflicts.push({
          id: `vacation-${activity.id}`,
          type: "vacation",
          employeeId: employee.id,
          activityIds: [activity.id],
          date: activity.date,
          message: `${employee.name} tiene "${activity.title}" durante una ausencia.`,
        });
      }
      const shift = getShiftForDate(employee, activity.date);
      if (shift && (activity.start < shift.from || activity.end > shift.to)) {
        conflicts.push({
          id: `shift-${activity.id}`,
          type: "outside-shift",
          employeeId: employee.id,
          activityIds: [activity.id],
          date: activity.date,
          message: `"${activity.title}" está fuera de la jornada habitual de ${employee.name}.`,
        });
      }
      for (let otherIndex = index + 1; otherIndex < employeeActivities.length; otherIndex += 1) {
        const other = employeeActivities[otherIndex];
        if (!activitiesOverlap(activity, other)) continue;
        conflicts.push({
          id: `overlap-${activity.id}-${other.id}`,
          type: "overlap",
          employeeId: employee.id,
          activityIds: [activity.id, other.id],
          date: activity.date,
          message: `${employee.name} tiene dos actividades solapadas: "${activity.title}" y "${other.title}".`,
        });
        if (activity.location && activity.location === other.location) {
          conflicts.push({
            id: `location-${activity.id}-${other.id}`,
            type: "location",
            employeeId: employee.id,
            activityIds: [activity.id, other.id],
            date: activity.date,
            message: `Posible conflicto de ubicación en ${activity.location} para ${employee.name}.`,
          });
        }
      }
    }

    return {
      employee,
      activities: employeeActivities,
      vacationDates: vacations.flatMap((vacation) => [vacation.start, vacation.end]),
      conflicts,
      availability: conflicts.length > 0 ? "conflict" : vacations.length > 0 ? "vacation" : "available",
    };
  });
}
