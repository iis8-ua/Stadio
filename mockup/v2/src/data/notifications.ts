import { getNotificationSettings, type NotificationRule } from "../features/settings/notificationSettings";
import { severityRank, shouldNotifyClients } from "../features/facilities/incidents";
import type { Incident } from "../types";

export type NotificationType = "info" | "warning" | "success" | "error";

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  detail: string;
  type: NotificationType;
  time: string;
  read: boolean;
}

/**
 * Notificaciones estáticas de la demo. Las incidencias se generan de forma
 * dinámica desde el store compartido de instalaciones.
 */
export const notifications: AppNotification[] = [
  {
    id: "n2",
    title: "Aviso de clase completa",
    description: "La clase de Spinning de las 19:00 está al 100%.",
    detail:
      "La sesión de Spinning de hoy a las 19:00 ha alcanzado su capacidad máxima, por lo que no admite más reservas.",
    type: "info",
    time: "Hace 25 min",
    read: false,
  },
  {
    id: "n5",
    title: "Reserva confirmada",
    description: "Plaza confirmada para la clase de HIIT del jueves.",
    detail:
      "La reserva para la clase de HIIT del jueves a las 18:00 con Carlos está confirmada. Recuerda llegar 10 minutos antes para preparar el material.",
    type: "success",
    time: "Hace 1 día",
    read: true,
  },
];

function incidentNotification(incident: Incident, role: string | null): AppNotification {
  const client = role === "client";
  const type: NotificationType =
    incident.severity === "Crítica" || incident.severity === "Alta"
      ? "error"
      : incident.severity === "Media"
        ? "warning"
        : "info";

  return {
    id: `incident-${incident.id}`,
    title: client
      ? incident.severity === "Crítica"
        ? "Aviso importante del gimnasio"
        : "Incidencia en instalaciones"
      : `Incidencia ${incident.severity.toLowerCase()}: ${incident.title}`,
    description: `${incident.title} · ${incident.location}`,
    detail: `${incident.description} Estado: ${incident.status}.${
      client
        ? " Si tienes una reserva afectada, revisa la disponibilidad antes de acudir."
        : " Revisa el estado de la instalación y actualiza la incidencia cuando se resuelva."
    }`,
    type,
    time: incident.date,
    read: false,
  };
}

/**
 * Notificaciones adaptadas al rol:
 * - Personal: todas las incidencias activas.
 * - Cliente: solo roturas o cierres que afectan al uso de instalaciones.
 */
export function buildNotifications(
  role: string | null,
  incidents: Incident[] = [],
  rules: NotificationRule[] = getNotificationSettings()
): AppNotification[] {
  const classReminder = rules.find((rule) => rule.id === "classReminder")?.enabled ?? true;
  const importantIncidents = rules.find((rule) => rule.id === "importantIncidents")?.enabled ?? true;
  const rest = notifications.filter((notification) => {
    if (notification.id === "n2" && !classReminder) return false;
    if (notification.id === "n5" && !classReminder) return false;
    return true;
  });

  const incidentItems = importantIncidents
    ? incidents
        .filter((incident) => incident.status !== "Resuelta")
        .filter((incident) => role !== "client" || shouldNotifyClients(incident))
        .sort((a, b) => severityRank(b.severity) - severityRank(a.severity))
        .map((incident) => incidentNotification(incident, role))
    : [];

  return [...incidentItems, ...rest];
}
