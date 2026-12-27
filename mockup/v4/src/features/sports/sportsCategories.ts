import { clients } from "../../data/users";
import { getClientProfile } from "../profile/clientProfile";

export type ClientSex = "Hombre" | "Mujer";

export type CategoryCompatibilityResult =
  | { ok: true }
  | { ok: false; message: string };

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Comprueba si la categoría de una clase permite el sexo del cliente. */
export function validateCategoryCompatibility(
  category: string | undefined | null,
  sex: ClientSex | undefined | null
): CategoryCompatibilityResult {
  const value = normalize(category ?? "");
  if (value === "femenino") {
    if (sex === "Mujer") return { ok: true };
    return { ok: false, message: "Esta clase es solo para mujeres." };
  }
  if (value === "masculino") {
    if (sex === "Hombre") return { ok: true };
    return { ok: false, message: "Esta clase es solo para hombres." };
  }
  return { ok: true };
}

/**
 * Sexo del cliente para validar categorías. Usa el perfil editado si existe y
 * devuelve null para ids desconocidos (fixtures de tests antiguos).
 */
export function getClientSexForRules(clientId: string): ClientSex | null {
  const client = clients.find((item) => item.id === clientId);
  if (!client) return null;
  const profile = getClientProfile(clientId);
  if (profile.sex === "Hombre" || profile.sex === "Mujer") return profile.sex;
  return client.sex;
}
