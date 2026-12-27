import { describe, expect, it } from "vitest";
import { employees } from "../../data/employees";
import {
  getAvailableVacationRoles,
  getVacationCalendarEmployees,
} from "./vacationFilters";

describe("filtros de vacaciones por rol", () => {
  it("filtra empleados activos por un rol concreto", () => {
    const all = getVacationCalendarEmployees(employees, "Todos");
    expect(all.every((employee) => employee.status === "Activo")).toBe(true);

    const instructors = getVacationCalendarEmployees(employees, "class_instructor");
    expect(instructors.map((employee) => employee.id).sort()).toEqual([
      "emp1",
      "emp2",
      "emp3",
      "emp4",
    ]);
    expect(instructors.every((employee) => employee.roles.includes("class_instructor"))).toBe(true);

    const reception = getVacationCalendarEmployees(employees, "reception");
    expect(reception.map((employee) => employee.id)).toEqual(["emp12"]);

    const maintenance = getVacationCalendarEmployees(employees, "maintenance");
    expect(maintenance.map((employee) => employee.id)).toEqual(["emp13"]);
  });

  it("incluye a los empleados con varios roles en cada rol que tienen", () => {
    const personal = getVacationCalendarEmployees(employees, "personal").map((e) => e.id);
    const fitness = getVacationCalendarEmployees(employees, "fitness_instructor").map((e) => e.id);
    const classes = getVacationCalendarEmployees(employees, "class_instructor").map((e) => e.id);

    expect(personal).toContain("emp1");
    expect(fitness).toContain("emp1");
    expect(classes).toContain("emp1");
  });

  it("excluye empleados inactivos del calendario y de los roles disponibles", () => {
    const inactive = {
      ...employees[0],
      id: "emp-inactivo",
      name: "Empleado Inactivo",
      status: "Inactivo" as const,
      roles: ["personal" as const],
    };
    const list = [...employees, inactive];

    const personal = getVacationCalendarEmployees(list, "personal");
    expect(personal.some((employee) => employee.id === "emp-inactivo")).toBe(false);
    expect(getVacationCalendarEmployees(list, "Todos").some((e) => e.id === "emp-inactivo")).toBe(false);
    expect(getAvailableVacationRoles(list)).toContain("personal");
  });

  it("devuelve solo los roles presentes en empleados activos", () => {
    const onlyReception = employees.filter((employee) =>
      employee.roles.includes("reception")
    );
    expect(getAvailableVacationRoles(onlyReception)).toEqual(["reception"]);
    expect(getAvailableVacationRoles([])).toEqual([]);
  });
});
