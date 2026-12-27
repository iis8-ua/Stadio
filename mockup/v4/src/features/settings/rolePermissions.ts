import { useSyncExternalStore } from "react";
import type { Role, TrainerProfile } from "../../types";

/**
 * Roles y permisos.
 *
 * `Role` representa el rol de autenticación (admin, reception, trainer,
 * client). Los perfiles docentes se configuran como roles adicionales y se
 * combinan con el rol base del entrenador.
 */

export type RoleConfigId =
  | Role
  | "class_instructor"
  | "fitness_instructor"
  | "sports_monitor";

export type PermissionAction = "view" | "create" | "edit" | "delete" | "manage";

export interface Permission {
  id: string;
  label: string;
  description: string;
  group: string;
  module: string;
  action: PermissionAction;
}

export interface PermissionModule {
  id: string;
  label: string;
  permissions: Partial<Record<PermissionAction, string>>;
}

export interface RolePermissionConfig {
  id: RoleConfigId;
  name: string;
  description: string;
  permissions: string[];
}

export const ACTION_LABELS: Record<PermissionAction, string> = {
  view: "Consultar",
  create: "Crear",
  edit: "Editar",
  delete: "Eliminar",
  manage: "Administrar",
};

export const PERMISSION_MODULES: PermissionModule[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    permissions: { view: "dashboard.ver", manage: "dashboard.administrar" },
  },
  {
    id: "clients",
    label: "Clientes",
    permissions: {
      view: "clientes.ver",
      create: "clientes.crear",
      edit: "clientes.editar",
      delete: "clientes.eliminar",
      manage: "clientes.gestionar",
    },
  },
  {
    id: "employees",
    label: "Empleados",
    permissions: {
      view: "empleados.ver",
      create: "empleados.crear",
      edit: "empleados.editar",
      delete: "empleados.eliminar",
      manage: "empleados.gestionar",
    },
  },
  {
    id: "classes",
    label: "Clases",
    permissions: {
      view: "clases.ver",
      create: "clases.crear",
      edit: "clases.editar",
      delete: "clases.eliminar",
      manage: "clases.gestionar",
    },
  },
  {
    id: "sports",
    label: "Deportes",
    permissions: {
      view: "deportes.ver_reservas",
      create: "deportes.crear",
      edit: "deportes.editar",
      delete: "deportes.eliminar",
      manage: "deportes.gestionar",
    },
  },
  {
    id: "bookings",
    label: "Reservas",
    permissions: {
      view: "reservas.ver",
      create: "reservas.reservar",
      edit: "reservas.gestionar",
      delete: "reservas.eliminar",
      manage: "reservas.administrar",
    },
  },
  {
    id: "promotions",
    label: "Promociones",
    permissions: {
      view: "promociones.ver",
      create: "promociones.crear",
      edit: "promociones.editar",
      delete: "promociones.eliminar",
      manage: "promociones.gestionar",
    },
  },
  {
    id: "facilities",
    label: "Instalaciones",
    permissions: {
      view: "instalaciones.ver",
      create: "instalaciones.crear",
      edit: "instalaciones.editar",
      delete: "instalaciones.eliminar",
      manage: "sala.gestionar",
    },
  },
  {
    id: "analytics",
    label: "Estadísticas",
    permissions: { view: "analitica.ver", manage: "ia.usar" },
  },
  {
    id: "notifications",
    label: "Notificaciones",
    permissions: {
      view: "notificaciones.ver",
      manage: "notificaciones.gestionar",
    },
  },
  {
    id: "settings",
    label: "Configuración",
    permissions: {
      view: "configuracion.ver",
      edit: "config.editar",
      manage: "roles.gestionar",
    },
  },
];

export const PERMISSIONS: Permission[] = PERMISSION_MODULES.flatMap((module) =>
  (Object.entries(module.permissions) as [PermissionAction, string][]).map(
    ([action, id]) => ({
      id,
      label: `${ACTION_LABELS[action]} · ${module.label}`,
      description: `${ACTION_LABELS[action]} en el módulo ${module.label}.`,
      group: module.label,
      module: module.id,
      action,
    })
  )
);

export const PERMISSION_GROUPS = PERMISSION_MODULES.map((module) => module.label);

const ALL_PERMISSIONS = PERMISSIONS.map((permission) => permission.id);

const RECEPTION_PERMISSIONS = ALL_PERMISSIONS.filter(
  (permission) =>
    !permission.startsWith("promociones.") &&
    !permission.startsWith("instalaciones.") &&
    permission !== "sala.gestionar" &&
    !permission.startsWith("configuracion.") &&
    permission !== "config.editar" &&
    permission !== "roles.gestionar"
);

export const DEFAULT_ROLES: RolePermissionConfig[] = [
  {
    id: "admin",
    name: "Administrador",
    description: "Acceso completo a la administración de STADIO.",
    permissions: ALL_PERMISSIONS,
  },
  {
    id: "reception",
    name: "Recepción",
    description:
      "Gestión diaria del club.",
    permissions: RECEPTION_PERMISSIONS,
  },
  {
    id: "maintenance",
    name: "Mantenimiento",
    description: "Avisos de incidencias y cierre de reparaciones.",
    permissions: ["dashboard.ver"],
  },
  {
    id: "trainer",
    name: "Entrenador personal",
    description: "Clientes, rutinas y seguimiento personalizado.",
    permissions: [
      "dashboard.ver",
      "clientes.ver",
      "clientes.crear",
      "clientes.editar",
      "clientes.gestionar",
      "clases.ver",
      "clases.editar",
      "clases.gestionar",
      "deportes.ver_reservas",
      "deportes.gestionar",
      "reservas.ver",
      "reservas.gestionar",
      "instalaciones.ver",
      "sala.gestionar",
      "analitica.ver",
      "ia.usar",
    ],
  },
  {
    id: "class_instructor",
    name: "Instructor de clases",
    description: "Clases colectivas, materiales y ocupación de sus sesiones.",
    permissions: [
      "dashboard.ver",
      "clases.ver",
      "clases.crear",
      "clases.editar",
      "clases.gestionar",
      "deportes.ver_reservas",
      "instalaciones.ver",
    ],
  },
  {
    id: "fitness_instructor",
    name: "Instructor de sala",
    description: "Sala, equipamiento, incidencias y ocupación.",
    permissions: [
      "dashboard.ver",
      "instalaciones.ver",
      "instalaciones.editar",
      "sala.gestionar",
    ],
  },
  {
    id: "sports_monitor",
    name: "Monitor deportivo",
    description: "Actividades deportivas y reservas de pistas.",
    permissions: [
      "dashboard.ver",
      "deportes.ver_reservas",
      "deportes.editar",
      "reservas.ver",
      "instalaciones.ver",
    ],
  },
  {
    id: "client",
    name: "Cliente",
    description: "Entrenamiento, reservas, progreso y perfil personal.",
    permissions: ["reservas.reservar", "ia.usar"],
  },
];

const STORAGE_KEY = "stadio.rolesPermissions.v2";

function cloneRoles(roles: RolePermissionConfig[] = DEFAULT_ROLES): RolePermissionConfig[] {
  return roles.map((role) => ({ ...role, permissions: [...role.permissions] }));
}

function normalize(value: unknown): RolePermissionConfig[] {
  if (!Array.isArray(value)) return cloneRoles();
  return DEFAULT_ROLES.map((fallback) => {
    const raw = value.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && (item as Record<string, unknown>).id === fallback.id
    );
    if (!raw) return { ...fallback, permissions: [...fallback.permissions] };
    const permissions = Array.isArray(raw.permissions)
      ? raw.permissions.filter((permission): permission is string => typeof permission === "string")
      : [];
    const valid = new Set(ALL_PERMISSIONS);
    return {
      ...fallback,
      name: typeof raw.name === "string" && raw.name.trim() ? raw.name : fallback.name,
      permissions: fallback.id === "admin"
        ? [...ALL_PERMISSIONS]
        : permissions.filter((permission) => valid.has(permission)),
    };
  });
}

function read(): RolePermissionConfig[] {
  if (typeof window === "undefined") return cloneRoles();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw) as unknown) : cloneRoles();
  } catch {
    return cloneRoles();
  }
}

let roles: RolePermissionConfig[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(roles));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function subscribeRoles(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getRoles(): RolePermissionConfig[] {
  return roles;
}

export function updateRoleConfig(
  id: RoleConfigId,
  patch: { name?: string; permissions?: string[] }
): void {
  roles = roles.map((role) =>
    role.id === id
      ? {
          ...role,
          ...patch,
          // El administrador conserva siempre el conjunto completo.
          permissions: id === "admin" ? [...ALL_PERMISSIONS] : patch.permissions ?? role.permissions,
        }
      : role
  );
  persist();
  emit();
}

export function useRoles(): RolePermissionConfig[] {
  return useSyncExternalStore(subscribeRoles, getRoles, getRoles);
}

export function roleConfigForProfile(profile: TrainerProfile): RoleConfigId {
  if (profile === "personal") return "trainer";
  return profile;
}

/** Permisos efectivos de una sesión, combinando entrenador base y perfil activo. */
export function getEffectivePermissions(
  role: Role | null,
  trainerProfile?: TrainerProfile | null,
  configs: RolePermissionConfig[] = roles
): string[] {
  if (!role) return [];
  const base = configs.find((item) => item.id === role);
  if (!base) return [];
  if (role !== "trainer" || !trainerProfile || trainerProfile === "personal") {
    return base.permissions;
  }
  const profile = configs.find((item) => item.id === roleConfigForProfile(trainerProfile));
  return [...new Set([...base.permissions, ...(profile?.permissions ?? [])])];
}

/** ¿Tiene la sesión el permiso indicado? Sin permiso requerido, siempre sí. */
export function hasPermission(
  role: Role | null,
  permission?: string,
  trainerProfile?: TrainerProfile | null
): boolean {
  if (!permission) return true;
  if (!role) return false;
  return getEffectivePermissions(role, trainerProfile).includes(permission);
}
