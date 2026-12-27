import { createContext, useContext } from "react";
import type { Role, TrainerProfile } from "../../types";

export interface LoginOptions {
  /** Empleado autenticado (en producción vendrá del backend). */
  trainerEmployeeId?: string;
  /** Rol docente con el que se quiere entrar. Si se omite, se resuelve el rol por defecto. */
  trainerProfile?: TrainerProfile;
}

export interface AuthContextValue {
  role: Role | null;
  /** Rol docente activo cuando `role === "trainer"`. */
  trainerProfile: TrainerProfile | null;
  /** Empleado autenticado en el portal docente. */
  trainerEmployeeId: string | null;
  /** Todos los roles docentes del empleado autenticado. */
  trainerRoles: TrainerProfile[];
  login: (role: Role, options?: LoginOptions) => void;
  setTrainerProfile: (profile: TrainerProfile) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue>({
  role: null,
  trainerProfile: null,
  trainerEmployeeId: null,
  trainerRoles: [],
  login: () => {},
  setTrainerProfile: () => {},
  logout: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

/** Ruta inicial del espacio correspondiente a cada rol (RF-03). */
export function homeForRole(role: Role): string {
  if (role === "trainer") return "/trainer/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/client/dashboard";
}

/** Etiqueta legible del perfil del personal docente. */
export function trainerProfileLabel(profile: TrainerProfile | null): string {
  if (profile === "class_instructor") return "Instructor de clases";
  if (profile === "fitness_instructor") return "Instructor de fitness";
  if (profile === "sports_monitor") return "Monitor deportivo";
  return "Entrenador personal";
}
