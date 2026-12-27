import { EMPLOYEE_ROLES } from "../../data/employees";
import type { Employee, EmployeeRole } from "../../types";

export type VacationRoleFilter = EmployeeRole | "Todos";

/** Empleados activos que entran en el calendario según el rol seleccionado. */
export function getVacationCalendarEmployees(
  employees: Employee[],
  roleFilter: VacationRoleFilter = "Todos"
): Employee[] {
  return employees.filter(
    (employee) =>
      employee.status === "Activo" &&
      (roleFilter === "Todos" || employee.roles.includes(roleFilter))
  );
}

/** Roles disponibles entre los empleados activos, en el orden de la aplicación. */
export function getAvailableVacationRoles(employees: Employee[]): EmployeeRole[] {
  const active = employees.filter((employee) => employee.status === "Activo");
  return EMPLOYEE_ROLES.filter((role) =>
    active.some((employee) => employee.roles.includes(role))
  );
}
