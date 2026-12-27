import { getClients } from "../clients/clientsStore";
import { getEmployeesState } from "../employees/employeesStore";

function normalizeName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Intenta asociar un usuario de la comunidad con un cliente o empleado real
 * para poder mostrar su foto de perfil.
 */
export function resolveCommunityIdentity(
  userId: string
): { kind: "client" | "employee"; id: string } | null {
  const normalized = normalizeName(userId);
  if (normalized === "israel") {
    const current = getClients().find((client) => client.id === "c1");
    if (current) return { kind: "client", id: current.id };
  }
  const client = getClients().find(
    (item) =>
      item.id.toLowerCase() === normalized ||
      normalizeName(item.name) === normalized ||
      normalizeName(item.name.split(" ")[0]) === normalized
  );
  if (client) return { kind: "client", id: client.id };
  const employee = getEmployeesState().find(
    (item) =>
      item.id.toLowerCase() === normalized ||
      normalizeName(item.name) === normalized ||
      normalizeName(item.name.split(" ")[0]) === normalized
  );
  if (employee) return { kind: "employee", id: employee.id };
  return null;
}
