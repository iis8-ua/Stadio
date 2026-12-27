import type { Employee, EmployeeRole, Equipment, FacilityRoom, Incident, SportType } from "../types";

export const EMPLOYEE_ROLES: EmployeeRole[] = [
  "personal",
  "class_instructor",
  "fitness_instructor",
  "sports_monitor",
  "reception",
  "maintenance",
];

export const EMPLOYEE_ROLE_LABELS: Record<EmployeeRole, string> = {
  personal: "Entrenador personal",
  class_instructor: "Instructor de clases",
  fitness_instructor: "Instructor de fitness",
  sports_monitor: "Monitor deportivo",
  reception: "Recepción",
  maintenance: "Mantenimiento",
};

export const TEACHING_ROLES: EmployeeRole[] = ["class_instructor"];

export function canTeach(roles: EmployeeRole[]): boolean {
  return roles.some((r) => TEACHING_ROLES.includes(r));
}

export function roleLabel(roles: EmployeeRole[]): string {
  if (roles.length === 0) return "—";
  return roles.map((r) => EMPLOYEE_ROLE_LABELS[r]).join(" · ");
}

export const employees: Employee[] = [
  { id: "emp1", name: "Carlos Ruiz", email: "carlos@stadio.com", phone: "+34 611 000 001", sex: "Hombre", birthDate: "12/05/1988", address: "Calle Alcalá 40", city: "Madrid", postalCode: "28014", roles: ["personal", "fitness_instructor", "class_instructor"], schedule: "Lunes-Viernes 16:00-22:00", availability: "Tardes de lunes a viernes", status: "Activo", classIds: ["spinning"], initials: "CR", color: "#d71920", vacations: [{ id: "v1", start: "2026-08-12", end: "2026-08-26" }, { id: "v6", start: "2026-11-10", end: "2026-11-14" }, { id: "v14", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp2", name: "Diego Torres", email: "diego@stadio.com", phone: "+34 611 000 002", sex: "Hombre", birthDate: "03/09/1991", address: "Gran Vía 22", city: "Madrid", postalCode: "28013", roles: ["class_instructor", "sports_monitor"], sports: ["padel", "tennis"], schedule: "Martes-Sábado 08:00-14:00", availability: "Mañanas de martes a sábado", status: "Activo", classIds: ["hiit", "boxeo", "crossfit"], initials: "DT", color: "#2563eb", vacations: [{ id: "v7", start: "2026-11-09", end: "2026-11-13" }, { id: "v15", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp3", name: "Marta López", email: "marta@stadio.com", phone: "+34 611 000 003", sex: "Mujer", birthDate: "27/01/1994", address: "Calle Fuencarral 60", city: "Madrid", postalCode: "28004", roles: ["class_instructor", "sports_monitor"], sports: ["tennis", "padel"], schedule: "Lunes, Miércoles, Viernes", status: "Activo", classIds: ["yoga", "pilates"], initials: "ML", color: "#16a34a", vacations: [{ id: "v2", start: "2026-09-05", end: "2026-09-19" }, { id: "v8", start: "2026-11-16", end: "2026-11-20" }, { id: "v16", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp4", name: "Sara Jiménez", email: "sara@stadio.com", phone: "+34 611 000 004", sex: "Mujer", birthDate: "19/07/1990", address: "Paseo del Prado 12", city: "Madrid", postalCode: "28014", roles: ["class_instructor", "sports_monitor"], sports: ["padel"], schedule: "Miércoles 20:30", status: "Activo", classIds: ["zumba"], initials: "SJ", color: "#db2777", vacations: [{ id: "v3", start: "2026-09-08", end: "2026-09-12" }, { id: "v9", start: "2026-11-23", end: "2026-11-27" }, { id: "v17", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp7", name: "Raúl Ortega", email: "raul@stadio.com", phone: "+34 611 000 007", sex: "Hombre", birthDate: "14/06/1986", address: "Calle del Pez 8", city: "Madrid", postalCode: "28004", roles: ["personal"], schedule: "Lunes-Viernes 09:00-20:00", status: "Activo", classIds: [], initials: "RO", color: "#f59e0b", vacations: [{ id: "v10", start: "2026-11-24", end: "2026-11-28" }, { id: "v18", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp9", name: "Lucía Ferrer", email: "lucia@stadio.com", phone: "+34 611 000 009", sex: "Mujer", birthDate: "11/04/1992", address: "Calle de la Marina 18", city: "Alicante", postalCode: "03002", roles: ["personal"], schedule: "Lunes-Viernes 09:00-14:00", availability: "Mañanas de lunes a viernes", status: "Activo", classIds: [], initials: "LF", color: "#0ea5e9", vacations: [{ id: "v11", start: "2026-11-12", end: "2026-11-16" }, { id: "v19", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp10", name: "Álvaro Gil", email: "alvaro@stadio.com", phone: "+34 611 000 010", sex: "Hombre", birthDate: "23/08/1994", address: "Calle de San Juan 44", city: "Alicante", postalCode: "03003", roles: ["sports_monitor"], sports: ["padel", "tennis"], schedule: "Lunes-Viernes 16:00-22:00", availability: "Tardes de lunes a viernes", status: "Activo", classIds: [], initials: "AG", color: "#f97316", vacations: [{ id: "v12", start: "2026-11-18", end: "2026-11-22" }, { id: "v20", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp11", name: "Pablo Ramos", email: "pablo@stadio.com", phone: "+34 611 000 011", sex: "Hombre", birthDate: "07/02/1989", address: "Avenida de Denia 102", city: "Alicante", postalCode: "03015", roles: ["fitness_instructor"], schedule: "Lunes-Viernes 07:00-15:00", availability: "Mañanas de lunes a viernes", status: "Activo", classIds: [], initials: "PR", color: "#6366f1", vacations: [{ id: "v13", start: "2026-11-25", end: "2026-11-29" }, { id: "v21", start: "2026-11-30", end: "2026-11-30" }] },
  { id: "emp12", name: "Elena Vidal", email: "recepcion@stadio.com", phone: "+34 611 000 012", sex: "Mujer", birthDate: "16/10/1992", address: "Calle Castaños 12", city: "Alicante", postalCode: "03001", roles: ["reception"], schedule: "Lunes-Viernes 08:00-16:00", availability: "Mañanas y tardes", status: "Activo", classIds: [], initials: "EV", color: "#0d9488", vacations: [] },
  { id: "emp13", name: "Sergio Navarro", email: "mantenimiento@stadio.com", phone: "+34 611 000 013", sex: "Hombre", birthDate: "22/03/1985", address: "Calle del Mar 5", city: "Alicante", postalCode: "03002", roles: ["maintenance"], schedule: "Lunes-Viernes 07:00-15:00", availability: "Mañanas", status: "Activo", classIds: [], initials: "SN", color: "#475569", vacations: [] },
];

export const equipment: Equipment[] = [
  { id: "eq1", name: "Press de banca olímpico", type: "Banco", location: "Zona pesas", status: "Disponible", lastMaintenance: "2026-08-15", nextMaintenance: "2027-02-15" },
  { id: "eq2", name: "Cinta de correr #1", type: "Cardio", location: "Zona cardio", status: "Disponible", lastMaintenance: "2026-08-20", nextMaintenance: "2027-02-20" },
  { id: "eq3", name: "Remo máquina", type: "Cardio", location: "Zona cardio", status: "Mantenimiento", lastMaintenance: "2026-08-10", nextMaintenance: "2026-09-10" },
  { id: "eq4", name: "Prensa de piernas 45º", type: "Máquina", location: "Zona pierna", status: "Disponible", lastMaintenance: "2026-07-25", nextMaintenance: "2027-01-25" },
  { id: "eq5", name: "Polea alta", type: "Máquina", location: "Zona pesas", status: "Fuera de servicio", lastMaintenance: "2026-08-02", nextMaintenance: "2026-10-02" },
  { id: "eq6", name: "Elíptica #2", type: "Cardio", location: "Zona cardio", status: "Disponible", lastMaintenance: "2026-08-18", nextMaintenance: "2027-02-18" },
  { id: "eq7", name: "Set de mancuernas 2-40kg", type: "Libre", location: "Zona pesas", status: "Disponible", lastMaintenance: "2026-08-05", nextMaintenance: "2027-02-05" },
  { id: "eq8", name: "Bicicleta estática #4", type: "Cardio", location: "Sala spinning", status: "Mantenimiento", lastMaintenance: "2026-08-12", nextMaintenance: "2026-09-12" },
  { id: "eq9", name: "Cinta de correr #3", type: "Cardio", location: "Zona cardio", status: "No disponible", lastMaintenance: "2026-08-12", nextMaintenance: "2026-12-15" },
];

export const facilityRooms: FacilityRoom[] = [
  { id: "r1", name: "Sala A", capacity: 30, status: "No disponible" },
  { id: "r2", name: "Sala B", capacity: 25, status: "Disponible" },
  { id: "r3", name: "Sala C", capacity: 40, status: "No disponible" },
  { id: "r4", name: "Box CrossFit", capacity: 22, status: "Disponible" },
  { id: "r5", name: "Sala spinning", capacity: 20, status: "Disponible" },
  { id: "r6", name: "Ring de boxeo", capacity: 16, status: "Disponible" },
];

export const incidents: Incident[] = [
  { id: "i1", title: "Sonido sala spinning distorsionado", description: "El audio se corta a volúmenes altos desde hace varios días.", location: "Sala spinning", area: "clases", status: "En proceso", date: "05 Sep 2026", severity: "Media", serviceImpact: false, notifyClients: false, responsible: "Servicio técnico" },
  { id: "i2", title: "Polea alta con cable desgastado", description: "El cable sufre desgaste visible y conviene revisarlo antes del próximo uso.", location: "Polea alta", area: "sala", status: "Abierta", date: "07 Sep 2026", severity: "Crítica", serviceImpact: true, notifyClients: true, responsible: "Mantenimiento", safety: true },
  { id: "i3", title: "Fuga de agua en vestuarios", description: "Pequeña fuga junto al lavabo del vestuario 2, moja el suelo.", location: "Vestuario 2", area: "instalaciones", status: "Resuelta", date: "28 Ago 2026", severity: "Media", serviceImpact: false, notifyClients: false, responsible: "Mantenimiento", resolvedAt: "28 Ago 2026" },
  { id: "i4", title: "Cinta #3 no arranca", description: "La cinta de correr se queda en standby y no responde al arranque.", location: "Cinta de correr #3", area: "sala", status: "En proceso", date: "06 Sep 2026", severity: "Alta", serviceImpact: true, notifyClients: true, responsible: "Servicio técnico", safety: true },
];

export function findEmployeeByName(name: string): Employee | undefined {
  const n = name.trim().toLowerCase();
  if (!n) return undefined;
  return (
    employees.find((e) => e.name.toLowerCase() === n) ??
    employees.find((e) => e.name.toLowerCase().startsWith(n)) ??
    employees.find((e) => e.name.toLowerCase().includes(n))
  );
}

export function findEmployeeById(id: string): Employee | undefined {
  return employees.find((e) => e.id === id);
}

/** Empleados que pueden ejercer como entrenador personal. */
export function getPersonalTrainers(): Employee[] {
  return employees.filter((e) => e.status === "Activo" && e.roles.includes("personal"));
}

/** Empleados que imparten clases colectivas. */
export function getClassInstructors(): Employee[] {
  return employees.filter((e) => e.status === "Activo" && e.roles.includes("class_instructor"));
}

/** Empleados que ejercen como instructor de sala. */
export function getFitnessInstructors(): Employee[] {
  return employees.filter((e) => e.status === "Activo" && e.roles.includes("fitness_instructor"));
}

/** Monitores deportivos, opcionalmente filtrados por deporte. */
export function getSportsMonitors(sport?: SportType): Employee[] {
  return employees.filter(
    (e) =>
      e.status === "Activo" &&
      e.roles.includes("sports_monitor") &&
      (!sport || e.sports?.includes(sport))
  );
}

const DAY_INDEX: Record<string, number> = {
  Lunes: 0, Martes: 1, "Miércoles": 2, Jueves: 3, Viernes: 4, "Sábado": 5, Domingo: 6,
};
const SCHEDULE_RANGE_RE = /^([A-Za-zÁÉÍÓÚáéíóúñÑ]+)-([A-Za-zÁÉÍÓÚáéíóúñÑ]+) (\d{2}:\d{2})-(\d{2}:\d{2})$/;

/**
 * Devuelve el turno de trabajo (entrada/salida) del empleado para una fecha,
 * según el horario que le asignó el administrador. `undefined` si no aplica.
 */
export function getShiftForDate(employee: Employee | undefined, dateIso: string): { from: string; to: string } | undefined {
  if (!employee) return undefined;
  const match = employee.schedule.match(SCHEDULE_RANGE_RE);
  if (!match) return undefined;
  const fromIdx = DAY_INDEX[match[1]];
  const toIdx = DAY_INDEX[match[2]];
  if (fromIdx === undefined || toIdx === undefined) return undefined;
  const day = (new Date(`${dateIso}T12:00:00`).getDay() + 6) % 7;
  const inRange = fromIdx <= toIdx ? day >= fromIdx && day <= toIdx : day >= fromIdx || day <= toIdx;
  if (!inRange) return undefined;
  return { from: match[3], to: match[4] };
}
