import { useSyncExternalStore } from "react";
import { employees, findEmployeeById } from "../../data/employees";
import { users } from "../../data/users";
import { CURRENT_TRAINER_ID } from "../trainer/personalTrainer";

export type EditableRole = "trainer" | "admin";

export interface UserProfileData {
  name: string;
  /** Apellidos, separados del nombre para poder mostrarlos y editarlos. */
  lastName?: string;
  email: string;
  phone: string;
  sex: string;
  birthDate: string;
  address: string;
  city: string;
  postalCode: string;
  /** Foto de perfil (data URL). Si no existe, se muestran las iniciales. */
  avatar?: string;
  /** Fecha de incorporación, cuando el sistema la conozca. */
  joinedAt?: string;
  /** Datos profesionales editables por el propio instructor (demo local). */
  skills?: string[];
  certifications?: string[];
  languages?: string;
  bio?: string;
}

const STORAGE_KEY = "stadio.userProfiles";

interface StoredProfiles {
  admin?: Partial<UserProfileData>;
  /** Perfil antiguo de un único entrenador; se migra al empleado actual. */
  trainer?: Partial<UserProfileData>;
  trainers?: Record<string, Partial<UserProfileData>>;
}

interface ProfileState {
  admin: UserProfileData;
  trainers: Record<string, UserProfileData>;
}

function trainerDefaults(employeeId: string): UserProfileData {
  const trainer = findEmployeeById(employeeId);
  return {
    name: trainer?.name ?? "Entrenador",
    email: trainer?.email ?? "",
    phone: trainer?.phone ?? "",
    sex: trainer?.sex ?? "Hombre",
    birthDate: trainer?.birthDate ?? "",
    address: trainer?.address ?? "",
    city: trainer?.city ?? "",
    postalCode: trainer?.postalCode ?? "",
    skills: [],
    certifications: [],
  };
}

function normalizeStringList(value: unknown): string[] | undefined {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return undefined;
}

function normalizeTrainerProfile(profile: UserProfileData): UserProfileData {
  return {
    ...profile,
    skills: normalizeStringList(profile.skills) ?? [],
    certifications: normalizeStringList(profile.certifications) ?? [],
  };
}

function adminDefaults(): UserProfileData {
  const admin = users.find((u) => u.role === "admin");
  return {
    name: admin?.name ?? "Administrador",
    email: admin?.email ?? "",
    phone: "+34 965 000 000",
    sex: "Mujer",
    birthDate: "18/06/1987",
    address: "Avenida Maisonnave 24",
    city: "Alicante",
    postalCode: "03001",
  };
}

function defaultState(): ProfileState {
  const trainers: Record<string, UserProfileData> = {};
  for (const employee of employees) trainers[employee.id] = trainerDefaults(employee.id);
  return { admin: adminDefaults(), trainers };
}

function readStored(): ProfileState {
  const base = defaultState();
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as StoredProfiles;
    const trainers = { ...base.trainers };
    // Compatibilidad con la versión anterior, que guardaba un único entrenador.
    if (parsed.trainer) {
      trainers[CURRENT_TRAINER_ID] = normalizeTrainerProfile({
        ...trainers[CURRENT_TRAINER_ID],
        ...parsed.trainer,
      });
    }
    for (const [employeeId, stored] of Object.entries(parsed.trainers ?? {})) {
      if (trainers[employeeId]) {
        trainers[employeeId] = normalizeTrainerProfile({
          ...trainers[employeeId],
          ...stored,
        });
      }
    }
    return {
      admin: { ...base.admin, ...parsed.admin },
      trainers,
    };
  } catch {
    return base;
  }
}

let state: ProfileState = readStored();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        admin: state.admin,
        trainer: state.trainers[CURRENT_TRAINER_ID],
        trainers: state.trainers,
      })
    );
  } catch {
    /* almacenamiento no disponible */
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getProfiles(): { trainer: UserProfileData; admin: UserProfileData } {
  return { trainer: state.trainers[CURRENT_TRAINER_ID], admin: state.admin };
}

export function updateUserProfile(role: EditableRole, patch: Partial<UserProfileData>): void {
  if (role === "admin") {
    state = { ...state, admin: { ...state.admin, ...patch } };
  } else {
    updateTrainerProfile(CURRENT_TRAINER_ID, patch);
    return;
  }
  persist();
  emit();
}

/** Actualiza el perfil editable del empleado indicado (no comparte datos entre perfiles). */
export function updateTrainerProfile(employeeId: string, patch: Partial<UserProfileData>): void {
  const current = state.trainers[employeeId] ?? trainerDefaults(employeeId);
  state = {
    ...state,
    trainers: { ...state.trainers, [employeeId]: { ...current, ...patch } },
  };
  persist();
  emit();
}

const fallbackTrainerProfiles = new Map<string, UserProfileData>();

function trainerSnapshot(employeeId: string): UserProfileData {
  const stored = state.trainers[employeeId];
  if (stored) {
    fallbackTrainerProfiles.delete(employeeId);
    return stored;
  }
  const cached = fallbackTrainerProfiles.get(employeeId);
  if (cached) return cached;
  const fallback = trainerDefaults(employeeId);
  fallbackTrainerProfiles.set(employeeId, fallback);
  return fallback;
}

/** Perfil editable (entrenador o administrador) reactivo a los cambios (RF-08). */
export function useUserProfile(role: EditableRole): UserProfileData {
  return useSyncExternalStore(
    subscribe,
    () => (role === "admin" ? state.admin : state.trainers[CURRENT_TRAINER_ID]),
    () => (role === "admin" ? state.admin : state.trainers[CURRENT_TRAINER_ID])
  );
}

/** Perfil editable del empleado que tiene la sesión iniciada en el portal docente. */
export function useTrainerProfile(employeeId: string): UserProfileData {
  return useSyncExternalStore(
    subscribe,
    () => trainerSnapshot(employeeId),
    () => trainerSnapshot(employeeId)
  );
}
