import type { Employee, TrainerProfile } from "../../types";
import { employees, findEmployeeById } from "../../data/employees";

/** Orden de prioridad cuando el empleado tiene varios roles docentes. */
export const TRAINER_PROFILE_ORDER: TrainerProfile[] = [
  "personal",
  "class_instructor",
  "fitness_instructor",
  "sports_monitor",
];

export const TRAINER_PROFILE_LABELS: Record<TrainerProfile, string> = {
  personal: "Entrenador personal",
  class_instructor: "Instructor de clases",
  fitness_instructor: "Instructor de fitness",
  sports_monitor: "Monitor deportivo",
};

export const TRAINER_PROFILE_SHORT_LABELS: Record<TrainerProfile, string> = {
  personal: "Personal",
  class_instructor: "Clases",
  fitness_instructor: "Sala",
  sports_monitor: "Deportes",
};

export const TRAINER_PROFILE_DESCRIPTIONS: Record<TrainerProfile, string> = {
  personal: "Clientes, rutinas y seguimiento personalizado.",
  class_instructor: "Clases colectivas, materiales y ocupación.",
  fitness_instructor: "Sala, equipamiento e incidencias.",
  sports_monitor: "Reservas de pádel y tenis.",
};

/**
 * Empleado de demostración que tiene varios roles docentes.
 * En producción, el empleado llegará de la sesión autenticada.
 */
export const DEMO_TRAINER_EMPLOYEE_ID = "emp3";

export function isTrainerProfile(value: unknown): value is TrainerProfile {
  return TRAINER_PROFILE_ORDER.includes(value as TrainerProfile);
}

/** Roles docentes que tiene realmente un empleado, en orden de prioridad. */
export function getTrainerRoles(employee: Employee | undefined): TrainerProfile[] {
  if (!employee) return [];
  return TRAINER_PROFILE_ORDER.filter((profile) => employee.roles.includes(profile));
}

export function getDefaultTrainerProfile(employee: Employee | undefined): TrainerProfile | null {
  return getTrainerRoles(employee)[0] ?? null;
}

/** Empleado autenticado en el portal docente. */
export function getTrainerEmployee(employeeId: string | null): Employee | undefined {
  return findEmployeeById(employeeId ?? DEMO_TRAINER_EMPLOYEE_ID);
}

/** Empleados con al menos un rol del portal docente. */
export function getTrainerEmployees(): Employee[] {
  return employees.filter((employee) => getTrainerRoles(employee).length > 0);
}
