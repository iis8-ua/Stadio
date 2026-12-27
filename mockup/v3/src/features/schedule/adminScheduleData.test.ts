import { describe, expect, it } from "vitest";
import type { Employee, GymClass, SportSession } from "../../types";
import {
  activitiesOverlap,
  buildUnifiedActivities,
  getEmployeeAvailability,
} from "./adminScheduleData";
import type { AdminScheduleActivity } from "./adminScheduleStore";

const employee: Employee = {
  id: "emp-test",
  name: "Empleado Prueba",
  email: "test@stadio.com",
  phone: "600000000",
  sex: "Hombre",
  birthDate: "01/01/1990",
  address: "",
  city: "Alicante",
  postalCode: "03001",
  roles: ["class_instructor"],
  schedule: "Lunes-Viernes 09:00-14:00",
  status: "Activo",
  classIds: [],
  initials: "EP",
  vacations: [{ id: "v1", start: "2026-11-05", end: "2026-11-05" }],
};

const adminActivity: AdminScheduleActivity = {
  id: "a1",
  title: "Reunión de equipo",
  type: "meeting",
  employeeIds: [employee.id],
  date: "2026-11-05",
  start: "10:00",
  end: "11:00",
  location: "Sala B",
  description: "",
  observations: "",
  createdAt: "2026-11-01T00:00:00.000Z",
};

const gymClass = {
  id: "c1", name: "Boxeo", day: "J", date: "2026-11-05", time: "15:00", duration: "60 min",
  trainer: employee.name, room: "Sala A", capacity: 16, booked: 10, description: "",
} as GymClass;

const sportSession = {
  id: "s1", templateId: "t1", sport: "padel", category: "Adultos", level: "Inicio",
  date: "2026-11-05", start: "12:00", end: "13:00", durationMinutes: 60, court: "Pista 1",
  monitorId: employee.id,
} as SportSession;

describe("planificación administrativa", () => {
  it("unifica clases, deportes y actividades internas sin duplicar", () => {
    const activities = buildUnifiedActivities([gymClass], [sportSession], [], [adminActivity]);
    expect(activities).toHaveLength(3);
    expect(activities.map((activity) => activity.type)).toEqual(["class", "sport", "meeting"]);
  });

  it("detecta solapamientos y vacaciones", () => {
    const activities = buildUnifiedActivities([], [], [], [adminActivity]);
    const overlapping = { ...activities[0], id: "a2", title: "Otra reunión", start: "10:30", end: "11:30" };
    expect(activitiesOverlap(activities[0], overlapping)).toBe(true);
    const availability = getEmployeeAvailability([employee], [...activities, overlapping], "2026-11-05", "2026-11-05")[0];
    expect(availability.availability).toBe("conflict");
    expect(availability.conflicts.some((conflict) => conflict.type === "overlap")).toBe(true);
    expect(availability.conflicts.some((conflict) => conflict.type === "vacation")).toBe(true);
  });
});
