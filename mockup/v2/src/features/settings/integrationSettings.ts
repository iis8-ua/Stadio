import { useSyncExternalStore } from "react";

/**
 * Integraciones externas.
 *
 * No se guardan claves ni credenciales privadas en el frontend. Los campos
 * sensibles deben gestionarse en el backend cuando exista el endpoint de
 * configuración y verificación correspondiente.
 */

export type IntegrationStatus =
  | "connected"
  | "disconnected"
  | "error"
  | "incomplete";

export type IntegrationCategory = "Comunicación" | "Aplicaciones";

export interface IntegrationField {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
  value: string;
}

export interface Integration {
  id: "email" | "push" | "app";
  name: string;
  description: string;
  category: IntegrationCategory;
  status: IntegrationStatus;
  lastSync?: string;
  lastConfiguredAt?: string;
  fields: IntegrationField[];
  testSupported: boolean;
}

const STORAGE_KEY = "stadio.integrationSettings.v1";

const DEFAULTS: Integration[] = [
  {
    id: "email",
    name: "Servicio de correo electrónico",
    description: "Envío de notificaciones y comunicaciones por email.",
    category: "Comunicación",
    status: "incomplete",
    fields: [
      { key: "host", label: "Servidor SMTP", placeholder: "smtp.dominio.com", required: true, value: "" },
      { key: "port", label: "Puerto", placeholder: "587", required: true, value: "587" },
      { key: "from", label: "Remitente", placeholder: "avisos@dominio.com", required: true, value: "" },
    ],
    testSupported: false,
  },
  {
    id: "push",
    name: "Servicio de notificaciones push",
    description: "Entrega de avisos a la aplicación móvil de clientes.",
    category: "Comunicación",
    status: "incomplete",
    fields: [
      { key: "projectId", label: "ID del proyecto", placeholder: "stadio-app", required: true, value: "" },
      { key: "senderId", label: "ID del remitente", placeholder: "000000000000", required: true, value: "" },
    ],
    testSupported: false,
  },
  {
    id: "app",
    name: "Aplicación de clientes",
    description: "Sincronización de datos y contenido con la app de clientes.",
    category: "Aplicaciones",
    status: "incomplete",
    fields: [
      { key: "appId", label: "ID de la aplicación", placeholder: "app_stadio", required: true, value: "" },
      { key: "apiUrl", label: "URL de sincronización", placeholder: "https://api.dominio.com", required: true, value: "" },
    ],
    testSupported: false,
  },
];

function clone(items: Integration[] = DEFAULTS): Integration[] {
  return items.map((item) => ({ ...item, fields: item.fields.map((field) => ({ ...field })) }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function normalizeStatus(value: unknown): IntegrationStatus {
  return value === "connected" || value === "disconnected" || value === "error"
    ? value
    : "incomplete";
}

function normalize(value: unknown): Integration[] {
  if (!Array.isArray(value)) return clone();
  return DEFAULTS.map((fallback) => {
    const raw = value.find((item) => isRecord(item) && item.id === fallback.id);
    if (!raw || !isRecord(raw)) return clone([fallback])[0];
    const fields = Array.isArray(raw.fields) ? raw.fields : [];
    return {
      ...fallback,
      status: normalizeStatus(raw.status),
      lastSync: typeof raw.lastSync === "string" ? raw.lastSync : undefined,
      lastConfiguredAt:
        typeof raw.lastConfiguredAt === "string" ? raw.lastConfiguredAt : undefined,
      fields: fallback.fields.map((fallbackField) => {
        const stored = fields.find(
          (field) => isRecord(field) && field.key === fallbackField.key
        );
        return {
          ...fallbackField,
          value:
            stored && isRecord(stored) && typeof stored.value === "string"
              ? stored.value
              : fallbackField.value,
        };
      }),
    };
  });
}

function read(): Integration[] {
  if (typeof window === "undefined") return clone();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw) as unknown) : clone();
  } catch {
    return clone();
  }
}

let integrations: Integration[] = read();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(integrations));
  } catch {
    /* almacenamiento no disponible */
  }
}

export function getIntegrations(): Integration[] {
  return integrations;
}

export function useIntegrations(): Integration[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getIntegrations,
    getIntegrations
  );
}

export function saveIntegrationFields(id: Integration["id"], values: Record<string, string>): void {
  integrations = integrations.map((integration) => {
    if (integration.id !== id) return integration;
    const fields = integration.fields.map((field) => ({
      ...field,
      value: values[field.key] ?? field.value,
    }));
    const complete = fields.filter((field) => field.required).every((field) => field.value.trim());
    return {
      ...integration,
      fields,
      // Nunca se marca como conectada sin una verificación real del backend.
      status: complete ? "disconnected" : "incomplete",
      lastConfiguredAt: new Date().toISOString(),
    };
  });
  persist();
  emit();
}

export function getIntegration(id: Integration["id"]): Integration | undefined {
  return integrations.find((integration) => integration.id === id);
}

export function isChannelConfigured(channel: "email" | "push"): boolean {
  const integration = getIntegration(channel);
  return integration?.status === "connected";
}
