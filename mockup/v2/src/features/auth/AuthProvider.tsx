import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Role, TrainerProfile } from "../../types";
import { findEmployeeById } from "../../data/employees";
import { AuthContext } from "./authContext";
import type { LoginOptions } from "./authContext";
import {
  DEMO_TRAINER_EMPLOYEE_ID,
  getTrainerRoles,
  isTrainerProfile,
} from "../trainer/trainerProfiles";

const ROLE_KEY = "stadio.role";
const PROFILE_KEY = "stadio.trainerProfile";
const EMPLOYEE_KEY = "stadio.trainerEmployeeId";

function isRole(value: unknown): value is Role {
  return value === "client" || value === "trainer" || value === "admin";
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function readStored<T>(key: string, check: (v: unknown) => v is T): T | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(key);
    return check(value) ? value : null;
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* almacenamiento no disponible */
  }
}

function resolveTrainerProfile(
  roles: TrainerProfile[],
  requested?: TrainerProfile,
  stored?: TrainerProfile | null
): TrainerProfile | null {
  if (requested && roles.includes(requested)) return requested;
  if (stored && roles.includes(stored)) return stored;
  return roles[0] ?? null;
}

/** Punto de entrada del rol autenticado según su destino (RF-03). */
export function AuthProvider({ children }: { children: ReactNode }) {
  // El rol se persiste para mantener la sesión al recargar la página (RF-01/RF-05).
  const [role, setRole] = useState<Role | null>(() => readStored(ROLE_KEY, isRole));
  // Empleado autenticado en el portal docente. En producción vendría del backend.
  const [trainerEmployeeId, setTrainerEmployeeIdState] = useState<string | null>(() => {
    return readStored(EMPLOYEE_KEY, isNonEmptyString) ?? DEMO_TRAINER_EMPLOYEE_ID;
  });
  // Rol docente activo dentro del empleado autenticado.
  const [trainerProfile, setTrainerProfileState] = useState<TrainerProfile | null>(() => {
    const employeeId = readStored(EMPLOYEE_KEY, isNonEmptyString) ?? DEMO_TRAINER_EMPLOYEE_ID;
    const roles = getTrainerRoles(findEmployeeById(employeeId));
    return resolveTrainerProfile(roles, undefined, readStored(PROFILE_KEY, isTrainerProfile));
  });

  const trainerRoles = useMemo(
    () => getTrainerRoles(findEmployeeById(trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID)),
    [trainerEmployeeId]
  );

  const login = (r: Role, options?: LoginOptions) => {
    setRole(r);
    writeStored(ROLE_KEY, r);

    if (r === "trainer") {
      const employeeId =
        options?.trainerEmployeeId ?? trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
      const roles = getTrainerRoles(findEmployeeById(employeeId));
      const next = resolveTrainerProfile(roles, options?.trainerProfile, trainerProfile);
      setTrainerEmployeeIdState(employeeId);
      setTrainerProfileState(next);
      writeStored(EMPLOYEE_KEY, employeeId);
      writeStored(PROFILE_KEY, next);
    } else {
      setTrainerEmployeeIdState(null);
      setTrainerProfileState(null);
      writeStored(EMPLOYEE_KEY, null);
      writeStored(PROFILE_KEY, null);
    }
  };

  const setTrainerProfile = (profile: TrainerProfile) => {
    if (!trainerRoles.includes(profile)) return;
    setTrainerProfileState(profile);
    writeStored(PROFILE_KEY, profile);
  };

  const logout = () => {
    setRole(null);
    setTrainerEmployeeIdState(null);
    setTrainerProfileState(null);
    writeStored(ROLE_KEY, null);
    writeStored(EMPLOYEE_KEY, null);
    writeStored(PROFILE_KEY, null);
  };

  return (
    <AuthContext.Provider
      value={{
        role,
        trainerProfile: role === "trainer" ? trainerProfile : null,
        trainerEmployeeId: role === "trainer" ? trainerEmployeeId : null,
        trainerRoles: role === "trainer" ? trainerRoles : [],
        login,
        setTrainerProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
