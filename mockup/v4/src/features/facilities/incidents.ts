import type { Incident, IncidentArea, IncidentSeverity } from "../../types";

export const INCIDENT_SEVERITIES: IncidentSeverity[] = [
  "Baja",
  "Media",
  "Alta",
  "Crítica",
];

export const INCIDENT_AREAS: IncidentArea[] = [
  "sala",
  "padel",
  "tenis",
  "clases",
  "instalaciones",
  "general",
];

export const INCIDENT_AREA_LABELS: Record<IncidentArea, string> = {
  sala: "Sala y equipamiento",
  padel: "Pistas de pádel",
  tenis: "Pistas de tenis",
  clases: "Clases y actividades dirigidas",
  instalaciones: "Instalaciones generales",
  general: "General",
};

export type IncidentAudience =
  | "admin"
  | "maintenance"
  | "fitness_instructor"
  | "class_instructor"
  | "sports_monitor"
  | "client";

export const INCIDENT_AUDIENCE_LABELS: Record<IncidentAudience, string> = {
  admin: "Administración",
  maintenance: "Mantenimiento",
  fitness_instructor: "Instructor de sala",
  class_instructor: "Instructor de clases",
  sports_monitor: "Monitor deportivo",
  client: "Clientes",
};

export function isIncidentActive(incident: Incident): boolean {
  return incident.status !== "Resuelta";
}

export function severityRank(severity: IncidentSeverity): number {
  if (severity === "Crítica") return 3;
  if (severity === "Alta") return 2;
  if (severity === "Media") return 1;
  return 0;
}

/** Alta o Crítica se consideran niveles graves. */
export function isSevereSeverity(severity: IncidentSeverity): boolean {
  return severityRank(severity) >= 2;
}

export function isSevereIncident(incident: Incident): boolean {
  return isSevereSeverity(incident.severity);
}

/** Solo las incidencias graves que afectan al servicio se comunican a clientes. */
export function shouldNotifyClients(incident: Incident): boolean {
  return (
    isIncidentActive(incident) &&
    isSevereIncident(incident) &&
    Boolean(incident.serviceImpact)
  );
}

/** La incidencia afecta a clientes en cuanto se marca como grave con impacto. */
export function derivesNotifyClients(
  severity: IncidentSeverity,
  serviceImpact: boolean | undefined
): boolean {
  return isSevereSeverity(severity) && Boolean(serviceImpact);
}

export function inferIncidentArea(location: string, title = ""): IncidentArea {
  const text = `${location} ${title}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (/padel|pista\s*\d+/.test(text)) return "padel";
  if (/tenis/.test(text)) return "tenis";
  if (/sala spinning|sala\s+[abc]\b|box crossfit|ring de boxeo|clase|actividad/.test(text)) {
    return "clases";
  }
  if (
    /polea|cinta|press|remo|prensa|eliptica|bicicleta|mancuernas|zona cardio|zona pesas|zona pierna|zona funcional|cardio|pesas|pierna|funcional|maquina|equipamiento/.test(
      text
    )
  ) {
    return "sala";
  }
  if (/piscina|vestuario|sauna|parque|zona comun|aseo|ducha/.test(text)) {
    return "instalaciones";
  }
  return "general";
}

export function getIncidentArea(incident: Incident): IncidentArea {
  return incident.area ?? inferIncidentArea(incident.location, incident.title);
}

export function recipientsForArea(
  area: IncidentArea,
  notifyClients: boolean
): IncidentAudience[] {
  const recipients: IncidentAudience[] = ["admin", "maintenance"];
  if (area === "sala") recipients.push("fitness_instructor");
  if (area === "clases") recipients.push("class_instructor");
  if (area === "padel" || area === "tenis") recipients.push("sports_monitor");
  if (notifyClients) recipients.push("client");
  return recipients;
}

export function getIncidentRecipients(incident: Incident): IncidentAudience[] {
  return recipientsForArea(
    getIncidentArea(incident),
    shouldNotifyClients(incident)
  );
}

/** ¿Esta incidencia debe aparecer en las notificaciones del rol indicado? */
export function isIncidentAddressedToRole(
  incident: Incident,
  role: string | null,
  trainerProfile?: string | null
): boolean {
  if (!role) return false;
  if (role === "admin" || role === "reception") return true;
  if (role === "maintenance") return true;
  if (role === "client") return shouldNotifyClients(incident);
  if (role === "trainer") {
    if (!trainerProfile) return false;
    return getIncidentRecipients(incident).includes(trainerProfile as IncidentAudience);
  }
  return false;
}

export function severityVariant(
  severity: IncidentSeverity
): "neutral" | "info" | "warning" | "error" {
  if (severity === "Crítica") return "error";
  if (severity === "Alta") return "warning";
  if (severity === "Media") return "info";
  return "neutral";
}
