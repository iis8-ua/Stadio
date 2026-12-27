import type { Incident, IncidentSeverity } from "../../types";

export const INCIDENT_SEVERITIES: IncidentSeverity[] = [
  "Baja",
  "Media",
  "Alta",
  "Crítica",
];

export function isIncidentActive(incident: Incident): boolean {
  return incident.status !== "Resuelta";
}

export function shouldNotifyClients(incident: Incident): boolean {
  return isIncidentActive(incident) && Boolean(incident.serviceImpact && incident.notifyClients);
}

export function severityVariant(
  severity: IncidentSeverity
): "neutral" | "info" | "warning" | "error" {
  if (severity === "Crítica") return "error";
  if (severity === "Alta") return "warning";
  if (severity === "Media") return "info";
  return "neutral";
}

export function severityRank(severity: IncidentSeverity): number {
  if (severity === "Crítica") return 3;
  if (severity === "Alta") return 2;
  if (severity === "Media") return 1;
  return 0;
}
