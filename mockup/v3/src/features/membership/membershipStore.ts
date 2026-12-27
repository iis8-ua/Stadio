import { useSyncExternalStore } from "react";
import {
  MEMBERSHIP_ADDON_IDS,
  isMembershipAddonId,
  type MembershipAddonId,
} from "./membershipConfig";

export interface ClientMembership {
  addons: MembershipAddonId[];
}

type MembershipState = Record<string, MembershipAddonId[]>;

const STORAGE_KEY = "stadio.clientMembership.v2";

/**
 * Combinaciones de ejemplo. El cliente actual (c1) conserva todos los accesos
 * para que las pantallas de la demo sigan siendo navegables. Los clientes con
 * entrenador personal asignado tienen activo el complemento PT.
 */
const DEFAULT_MEMBERSHIPS: MembershipState = {
  c1: ["sct", "padel", "tennis"],
  c2: ["sct", "padel", "pt"],
  c3: ["sct"],
  c4: ["padel", "pt"],
  c5: ["sct", "padel", "tennis", "pt"],
  c6: [],
  c7: ["sct", "pt"],
  c8: [],
  c9: ["pt"],
  c10: ["pt"],
};

function cloneDefaults(): MembershipState {
  return Object.fromEntries(
    Object.entries(DEFAULT_MEMBERSHIPS).map(([clientId, addons]) => [clientId, [...addons]])
  );
}

function normalizeAddons(value: unknown): MembershipAddonId[] {
  if (!Array.isArray(value)) return [];
  const selected = new Set(value.filter(isMembershipAddonId));
  return MEMBERSHIP_ADDON_IDS.filter((id) => selected.has(id));
}

function normalizeState(value: unknown): MembershipState | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const output: MembershipState = {};
  for (const [clientId, addons] of Object.entries(value as Record<string, unknown>)) {
    if (typeof clientId === "string" && clientId.length > 0) {
      output[clientId] = normalizeAddons(addons);
    }
  }
  return output;
}

function read(): MembershipState {
  if (typeof window === "undefined") return cloneDefaults();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaults();
    return normalizeState(JSON.parse(raw) as unknown) ?? cloneDefaults();
  } catch {
    return cloneDefaults();
  }
}

let memberships: MembershipState = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memberships));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function subscribeMemberships(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getMemberships(): MembershipState {
  return memberships;
}

export function getClientMembership(clientId: string): ClientMembership {
  return { addons: [...(memberships[clientId] ?? [])] };
}

export function setMembershipAddons(
  clientId: string,
  addons: MembershipAddonId[]
): void {
  memberships = { ...memberships, [clientId]: normalizeAddons(addons) };
  persist();
  emit();
}

export function setClientAddon(
  clientId: string,
  addon: MembershipAddonId,
  enabled: boolean
): void {
  const current = memberships[clientId] ?? [];
  const next = enabled
    ? [...current, addon]
    : current.filter((item) => item !== addon);
  setMembershipAddons(clientId, next);
}

export function hasMembershipAddon(
  clientId: string,
  addon: MembershipAddonId
): boolean {
  return (memberships[clientId] ?? []).includes(addon);
}

export function useMemberships(): MembershipState {
  return useSyncExternalStore(subscribeMemberships, getMemberships, getMemberships);
}

export function useClientMembership(clientId: string): ClientMembership {
  const all = useSyncExternalStore(subscribeMemberships, getMemberships, getMemberships);
  return { addons: all[clientId] ?? [] };
}
