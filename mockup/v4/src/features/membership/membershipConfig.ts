import type { FacilityType, SportType } from "../../types";

/**
 * Tipos de socio de STADIO.
 *
 * La base Stadio incluye sala, actividades dirigidas y piscina. Sobre ella se
 * activan complementos que desbloquean áreas concretas del portal cliente.
 */
export type MembershipAddonId = "sct" | "padel" | "tennis" | "pt";

export interface MembershipAddonConfig {
  id: MembershipAddonId;
  label: string;
  description: string;
  /** Áreas desbloqueadas por el complemento (texto para la interfaz). */
  areas: string[];
}

export const MEMBERSHIP_BASE = {
  id: "stadio",
  label: "Stadio",
  description: "Sala, actividades dirigidas y piscina",
} as const;

export const MEMBERSHIP_ADDONS: MembershipAddonConfig[] = [
  {
    id: "sct",
    label: "SCT",
    description: "Añade Hyrox y CrossFit a las reservas de clases.",
    areas: ["Hyrox", "CrossFit"],
  },
  {
    id: "padel",
    label: "Pádel",
    description: "Clases, entrenamientos personales y reserva de pistas de pádel.",
    areas: ["Clases de pádel", "Entrenamientos de pádel", "Pistas de pádel"],
  },
  {
    id: "tennis",
    label: "Tenis",
    description: "Clases, entrenamientos personales y reserva de pistas de tenis.",
    areas: ["Clases de tenis", "Entrenamientos de tenis", "Pistas de tenis"],
  },
  {
    id: "pt",
    label: "Personal Trainer (PT)",
    description:
      "Seguimiento personalizado con un entrenador personal asignado.",
    areas: ["Entrenador personal asignado", "Seguimiento personalizado"],
  },
];

export const MEMBERSHIP_ADDON_IDS: MembershipAddonId[] = MEMBERSHIP_ADDONS.map(
  (addon) => addon.id
);

export function isMembershipAddonId(value: unknown): value is MembershipAddonId {
  return MEMBERSHIP_ADDON_IDS.includes(value as MembershipAddonId);
}

export function getMembershipAddon(
  id: MembershipAddonId
): MembershipAddonConfig | undefined {
  return MEMBERSHIP_ADDONS.find((addon) => addon.id === id);
}

/** Etiqueta legible del tipo de socio, p. ej. «Stadio + Pádel + Tenis». */
export function membershipLabel(addons: MembershipAddonId[]): string {
  const ordered = MEMBERSHIP_ADDON_IDS.filter((id) => addons.includes(id));
  const labels = ordered.map((id) => getMembershipAddon(id)?.label ?? id);
  return [MEMBERSHIP_BASE.label, ...labels].join(" + ");
}

export function addonForSport(sport: SportType): MembershipAddonId {
  return sport === "padel" ? "padel" : "tennis";
}

export function addonForFacility(type: FacilityType): MembershipAddonId | null {
  if (type === "padel") return "padel";
  if (type === "tennis") return "tennis";
  return null;
}

/** Complemento necesario para reservar una clase (CrossFit/Hyrox → SCT). */
export function addonForClass(nameOrId: string): MembershipAddonId | null {
  return /crossfit|hyrox/i.test(nameOrId) ? "sct" : null;
}
