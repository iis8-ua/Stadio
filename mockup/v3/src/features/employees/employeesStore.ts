import { useSyncExternalStore } from "react";
import type { Employee } from "../../types";
import { employees as seedEmployees } from "../../data/employees";

const STORAGE_KEY = "stadio.employees.v1";

function cloneList(list: Employee[]): Employee[] {
  return list.map((employee) => ({
    ...employee,
    roles: [...employee.roles],
    classIds: [...employee.classIds],
    vacations: employee.vacations.map((vacation) => ({ ...vacation })),
  }));
}

function normalizeList(value: unknown): Employee[] | null {
  if (!Array.isArray(value)) return null;
  const output: Employee[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Partial<Employee>;
    if (
      typeof raw.id !== "string" ||
      typeof raw.name !== "string" ||
      typeof raw.email !== "string"
    ) {
      continue;
    }
    const seed = seedEmployees.find((employee) => employee.id === raw.id);
    const roles = Array.isArray(raw.roles)
      ? raw.roles.filter((role): role is Employee["roles"][number] =>
          role === "personal" ||
          role === "class_instructor" ||
          role === "fitness_instructor" ||
          role === "sports_monitor" ||
          role === "reception" ||
          role === "maintenance"
        )
      : [];
    const classIds = Array.isArray(raw.classIds)
      ? raw.classIds.filter((id): id is string => typeof id === "string")
      : [];
    const vacations = Array.isArray(raw.vacations)
      ? raw.vacations
          .filter((vacation): vacation is { id: string; start: string; end: string } =>
            Boolean(vacation) &&
            typeof vacation === "object" &&
            typeof (vacation as { id?: unknown }).id === "string" &&
            typeof (vacation as { start?: unknown }).start === "string" &&
            typeof (vacation as { end?: unknown }).end === "string"
          )
          .map((vacation) => ({ ...vacation }))
      : [];
    const initials =
      typeof raw.initials === "string" && raw.initials
        ? raw.initials
        : raw.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
    const rawSchedule = typeof raw.schedule === "string" ? raw.schedule.trim() : "";
    const schedule =
      rawSchedule && !/^flexible$/i.test(rawSchedule)
        ? rawSchedule
        : seed?.schedule ?? "Lunes-Viernes 09:00-20:00";
    output.push({
      ...(seed ?? {
        phone: "",
        sex: "Hombre",
        birthDate: "",
        address: "",
        city: "",
        postalCode: "",
        schedule: "Lunes-Viernes 09:00-20:00",
        status: "Activo",
        color: "#111111",
      }),
      ...raw,
      schedule,
      roles,
      classIds,
      vacations,
      initials,
    } as Employee);
  }
  return output;
}

function read(): Employee[] {
  if (typeof window === "undefined") return cloneList(seedEmployees);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneList(seedEmployees);
    const stored = normalizeList(JSON.parse(raw) as unknown) ?? cloneList(seedEmployees);
    // Migración: añade empleados demo nuevos si aún no estaban guardados.
    const demoSeeds = ["emp12", "emp13"]
      .map((id) => seedEmployees.find((employee) => employee.id === id))
      .filter((employee): employee is Employee => Boolean(employee));
    const missingSeeds = demoSeeds.filter(
      (seed) => !stored.some((employee) => employee.id === seed.id)
    );
    if (missingSeeds.length > 0) {
      return [
        ...stored,
        ...missingSeeds.map((seed) => ({
          ...seed,
          roles: [...seed.roles],
          classIds: [...seed.classIds],
          vacations: seed.vacations.map((vacation) => ({ ...vacation })),
        })),
      ];
    }
    return stored;
  } catch {
    return cloneList(seedEmployees);
  }
}

let employees: Employee[] = read();

/** Mantiene sincronizado el array exportado por `data/employees.ts`. */
function syncPublicList(next: Employee[]): void {
  seedEmployees.splice(0, seedEmployees.length, ...next);
}

syncPublicList(employees);

const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

function commit(next: Employee[]): void {
  employees = next;
  syncPublicList(employees);
  persist();
  emit();
}

export function subscribeEmployees(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getEmployeesState(): Employee[] {
  return employees;
}

export function findEmployeeById(id: string | null | undefined): Employee | undefined {
  if (!id) return undefined;
  return employees.find((employee) => employee.id === id);
}

export function addEmployee(employee: Employee): void {
  commit([...employees, { ...employee }]);
}

export function updateEmployee(id: string, patch: Partial<Employee>): void {
  commit(employees.map((employee) => (employee.id === id ? { ...employee, ...patch } : employee)));
}

export function removeEmployee(id: string): void {
  commit(employees.filter((employee) => employee.id !== id));
}

export function useEmployees(): Employee[] {
  return useSyncExternalStore(subscribeEmployees, getEmployeesState, getEmployeesState);
}
