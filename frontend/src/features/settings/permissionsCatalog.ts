import type { Role } from '../../types'

export type RoleConfigId = Role | 'class_instructor' | 'fitness_instructor' | 'sports_monitor'

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'manage'

export interface Permission {
  id: string
  label: string
  description: string
  group: string
  module: string
  action: PermissionAction
}

export interface PermissionModule {
  id: string
  label: string
  permissions: Partial<Record<PermissionAction, string>>
}

export interface RolePermissionConfig {
  id: RoleConfigId
  name: string
  description: string
  permissions: string[]
}

export const ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'Consultar',
  create: 'Crear',
  edit: 'Editar',
  delete: 'Eliminar',
  manage: 'Administrar',
}

export const PERMISSION_MODULES: PermissionModule[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    permissions: { view: 'dashboard.ver', manage: 'dashboard.administrar' },
  },
  {
    id: 'clients',
    label: 'Clientes',
    permissions: {
      view: 'clientes.ver',
      create: 'clientes.crear',
      edit: 'clientes.editar',
      delete: 'clientes.eliminar',
      manage: 'clientes.gestionar',
    },
  },
  {
    id: 'employees',
    label: 'Empleados',
    permissions: {
      view: 'empleados.ver',
      create: 'empleados.crear',
      edit: 'empleados.editar',
      delete: 'empleados.eliminar',
      manage: 'empleados.gestionar',
    },
  },
  {
    id: 'classes',
    label: 'Clases',
    permissions: {
      view: 'clases.ver',
      create: 'clases.crear',
      edit: 'clases.editar',
      delete: 'clases.eliminar',
      manage: 'clases.gestionar',
    },
  },
  {
    id: 'sports',
    label: 'Deportes',
    permissions: {
      view: 'deportes.ver_reservas',
      create: 'deportes.crear',
      edit: 'deportes.editar',
      delete: 'deportes.eliminar',
      manage: 'deportes.gestionar',
    },
  },
  {
    id: 'bookings',
    label: 'Reservas',
    permissions: {
      view: 'reservas.ver',
      create: 'reservas.reservar',
      edit: 'reservas.gestionar',
      delete: 'reservas.eliminar',
      manage: 'reservas.administrar',
    },
  },
  {
    id: 'promotions',
    label: 'Promociones',
    permissions: {
      view: 'promociones.ver',
      create: 'promociones.crear',
      edit: 'promociones.editar',
      delete: 'promociones.eliminar',
      manage: 'promociones.gestionar',
    },
  },
  {
    id: 'facilities',
    label: 'Instalaciones',
    permissions: {
      view: 'instalaciones.ver',
      create: 'instalaciones.crear',
      edit: 'instalaciones.editar',
      delete: 'instalaciones.eliminar',
      manage: 'sala.gestionar',
    },
  },
  {
    id: 'analytics',
    label: 'Estadísticas',
    permissions: { view: 'analitica.ver', manage: 'ia.usar' },
  },
  {
    id: 'notifications',
    label: 'Notificaciones',
    permissions: {
      view: 'notificaciones.ver',
      manage: 'notificaciones.gestionar',
    },
  },
  {
    id: 'settings',
    label: 'Configuración',
    permissions: {
      view: 'configuracion.ver',
      edit: 'config.editar',
      manage: 'roles.gestionar',
    },
  },
]

export const PERMISSIONS: Permission[] = PERMISSION_MODULES.flatMap((module) =>
  (Object.entries(module.permissions) as [PermissionAction, string][]).map(([action, id]) => ({
    id,
    label: `${ACTION_LABELS[action]} · ${module.label}`,
    description: `${ACTION_LABELS[action]} en el módulo ${module.label}.`,
    group: module.label,
    module: module.id,
    action,
  })),
)

export const PERMISSION_GROUPS = PERMISSION_MODULES.map((module) => module.label)

export const ALL_PERMISSIONS = PERMISSIONS.map((permission) => permission.id)

export const ROLE_METADATA: Record<RoleConfigId, { name: string; description: string }> = {
  admin: {
    name: 'Administrador',
    description: 'Acceso completo a la administración de STADIO.',
  },
  reception: {
    name: 'Recepción',
    description: 'Gestión diaria del club.',
  },
  maintenance: {
    name: 'Mantenimiento',
    description: 'Avisos de incidencias y cierre de reparaciones.',
  },
  trainer: {
    name: 'Entrenador personal',
    description: 'Clientes, rutinas y seguimiento personalizado.',
  },
  class_instructor: {
    name: 'Instructor de clases',
    description: 'Clases colectivas, materiales y ocupación de sus sesiones.',
  },
  fitness_instructor: {
    name: 'Instructor de sala',
    description: 'Sala, equipamiento, incidencias y ocupación.',
  },
  sports_monitor: {
    name: 'Monitor deportivo',
    description: 'Actividades deportivas y reservas de pistas.',
  },
  client: {
    name: 'Cliente',
    description: 'Entrenamiento, reservas, progreso y perfil personal.',
  },
}

const RECEPTION_PERMISSIONS = ALL_PERMISSIONS.filter(
  (permission) =>
    !permission.startsWith('promociones.') &&
    !permission.startsWith('instalaciones.') &&
    permission !== 'sala.gestionar' &&
    !permission.startsWith('configuracion.') &&
    permission !== 'config.editar' &&
    permission !== 'roles.gestionar',
)

export const DEFAULT_ROLE_PERMISSIONS: Record<RoleConfigId, string[]> = {
  admin: ALL_PERMISSIONS,
  reception: RECEPTION_PERMISSIONS,
  maintenance: ['dashboard.ver'],
  trainer: [
    'dashboard.ver',
    'clientes.ver',
    'clientes.crear',
    'clientes.editar',
    'clientes.gestionar',
    'clases.ver',
    'clases.editar',
    'clases.gestionar',
    'deportes.ver_reservas',
    'deportes.gestionar',
    'reservas.ver',
    'reservas.gestionar',
    'instalaciones.ver',
    'sala.gestionar',
    'analitica.ver',
    'ia.usar',
  ],
  class_instructor: [
    'dashboard.ver',
    'clases.ver',
    'clases.crear',
    'clases.editar',
    'clases.gestionar',
    'deportes.ver_reservas',
    'instalaciones.ver',
  ],
  fitness_instructor: [
    'dashboard.ver',
    'instalaciones.ver',
    'instalaciones.editar',
    'sala.gestionar',
  ],
  sports_monitor: [
    'dashboard.ver',
    'deportes.ver_reservas',
    'deportes.editar',
    'reservas.ver',
    'instalaciones.ver',
  ],
  client: ['reservas.reservar', 'ia.usar'],
}

export const DEFAULT_ROLES: RolePermissionConfig[] = (
  Object.keys(ROLE_METADATA) as RoleConfigId[]
).map((id) => ({
  id,
  ...ROLE_METADATA[id],
  permissions: DEFAULT_ROLE_PERMISSIONS[id],
}))
