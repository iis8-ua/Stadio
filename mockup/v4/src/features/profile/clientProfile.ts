import { useSyncExternalStore } from "react";
import { currentClient as demoClient } from "../../data/users";
import { findClientById } from "../clients/clientsStore";
import type { Client } from "../../types";

export interface ClientProfileData {
  name: string;
  email: string;
  phone: string;
  sex: "Hombre" | "Mujer";
  birthDate: string;
  address: string;
  city: string;
  postalCode: string;
  weight: number;
  targetWeight: number;
  goal: string;
  frequency: string;
  /** Foto de perfil (data URL). Si no existe, se muestran las iniciales. */
  avatar?: string;
  /** ¿Ha verificado el cliente su correo electrónico? (RF-97) */
  emailVerified: boolean;
}

type ProfileMap = Record<string, ClientProfileData>;

const STORAGE_KEY = "stadio.clientProfiles.v2";
const LEGACY_KEY = "stadio.clientProfile";

function defaultProfileFor(client: Client): ClientProfileData {
  const isDemo = client.id === demoClient.id;
  return {
    name: client.name,
    email: client.email,
    phone: client.phone,
    sex: client.sex === "Mujer" ? "Mujer" : "Hombre",
    birthDate: client.birthDate || (isDemo ? "15/03/1995" : ""),
    address: isDemo ? "Calle Mayor 24" : "",
    city: isDemo ? "Madrid" : "",
    postalCode: isDemo ? "28013" : "",
    weight: client.weight || 0,
    targetWeight: client.targetWeight || 0,
    goal: client.goal,
    frequency: client.frequency,
    emailVerified: false,
  };
}

function defaultProfile(clientId = demoClient.id): ClientProfileData {
  const client = findClientById(clientId) ?? demoClient;
  return defaultProfileFor(client);
}

function normalizeProfile(value: unknown, fallback: ClientProfileData): ClientProfileData {
  if (!value || typeof value !== "object") return fallback;
  return { ...fallback, ...(value as Partial<ClientProfileData>) };
}

function read(): ProfileMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const output: ProfileMap = {};
        for (const [clientId, value] of Object.entries(parsed as Record<string, unknown>)) {
          if (typeof clientId === "string" && value && typeof value === "object") {
            output[clientId] = normalizeProfile(value, defaultProfile(clientId));
          }
        }
        return output;
      }
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const parsed: unknown = JSON.parse(legacyRaw);
      if (parsed && typeof parsed === "object") {
        return {
          [demoClient.id]: normalizeProfile(parsed, defaultProfile(demoClient.id)),
        };
      }
    }
    return {};
  } catch {
    return {};
  }
}

let profiles: ProfileMap = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function subscribeClientProfile(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProfilesMap(): ProfileMap {
  return profiles;
}

export function getClientProfile(clientId = demoClient.id): ClientProfileData {
  return profiles[clientId] ?? defaultProfile(clientId);
}

export function updateClientProfile(
  data: Partial<ClientProfileData>,
  clientId = demoClient.id
): void {
  const current = profiles[clientId] ?? defaultProfile(clientId);
  profiles = { ...profiles, [clientId]: { ...current, ...data } };
  persist();
  emit();
}

/** Perfil del cliente reactivo a los cambios (RF-08). */
export function useClientProfile(clientId = demoClient.id): ClientProfileData {
  const map = useSyncExternalStore(subscribeClientProfile, getProfilesMap, getProfilesMap);
  return map[clientId] ?? defaultProfile(clientId);
}

/** ¿Ha verificado el cliente su correo electrónico? (RF-97) */
export function isEmailVerified(clientId = demoClient.id): boolean {
  return Boolean(getClientProfile(clientId).emailVerified);
}

/** Marca el correo del cliente como verificado (RF-97). */
export function verifyClientEmail(clientId = demoClient.id): void {
  updateClientProfile({ emailVerified: true }, clientId);
}
