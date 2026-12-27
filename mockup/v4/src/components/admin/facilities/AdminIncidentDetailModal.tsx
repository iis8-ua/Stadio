import { Hammer } from "lucide-react";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { Field, Select } from "../../Input";
import { Modal } from "../../Modal";
import {
  addMaintenanceRecord,
  useMaintenanceRecords,
} from "../../../features/facilities/maintenanceStore";
import {
  updateIncidents,
  useEquipmentState,
  useIncidentState,
} from "../../../features/facilities/facilitiesStore";
import { useFacilitySpaces } from "../../../features/facilities/spacesStore";
import {
  derivesNotifyClients,
  getIncidentArea,
  INCIDENT_AREA_LABELS,
  severityVariant,
} from "../../../features/facilities/incidents";
import { appendAudit } from "../../../features/settings/auditLog";
import type { Incident, IncidentSeverity } from "../../../types";

const SEVERITIES: IncidentSeverity[] = ["Baja", "Media", "Alta", "Crítica"];
const STATUSES: Incident["status"][] = ["Abierta", "En proceso", "Resuelta"];

function todayText(): string {
  return new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

interface AdminIncidentDetailModalProps {
  incidentId: string | null;
  onClose: () => void;
}

export function AdminIncidentDetailModal({
  incidentId,
  onClose,
}: AdminIncidentDetailModalProps) {
  const incidents = useIncidentState();
  const equipment = useEquipmentState();
  const spaces = useFacilitySpaces();
  const maintenance = useMaintenanceRecords();
  const detail = incidentId ? incidents.find((incident) => incident.id === incidentId) ?? null : null;

  const resourceFor = (incident: Incident) => {
    const equipmentMatch = equipment.find((item) => item.name === incident.location);
    if (equipmentMatch) return { id: equipmentMatch.id, name: equipmentMatch.name, type: "Equipamiento" as const };
    const spaceMatch = spaces.find((item) => item.name === incident.location);
    if (spaceMatch) return { id: spaceMatch.id, name: spaceMatch.name, type: "Espacio" as const };
    return { id: `incident-location-${incident.id}`, name: incident.location, type: "Espacio" as const };
  };

  const setIncidentStatus = (incident: Incident, next: Incident["status"]) => {
    updateIncidents((current) =>
      current.map((item) =>
        item.id === incident.id
          ? { ...item, status: next, resolvedAt: next === "Resuelta" ? todayText() : undefined }
          : item
      )
    );
    appendAudit("Incidencias", `Incidencia ${incident.title} actualizada a ${next}.`, incident.location);
  };

  const generateMaintenance = (incident: Incident) => {
    if (maintenance.some((record) => record.incidentId === incident.id)) return;
    const resource = resourceFor(incident);
    addMaintenanceRecord({
      id: `maint-${Date.now()}`,
      resourceId: resource.id,
      resourceName: resource.name,
      resourceType: resource.type,
      kind: "Correctivo",
      description: `${incident.title}. ${incident.description}`,
      date: new Date().toISOString().slice(0, 10),
      responsible: incident.responsible,
      status: "Pendiente",
      observations: "Generado desde una incidencia.",
      incidentId: incident.id,
    });
    appendAudit("Incidencias", `Mantenimiento generado desde la incidencia ${incident.title}.`, incident.title);
    setIncidentStatus(incident, "En proceso");
  };

  return (
    <Modal open={detail !== null} onClose={onClose} title={detail?.title ?? "Incidencia"}>
      {detail && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant={severityVariant(detail.severity)}>{detail.severity}</Badge>
            <Badge variant={detail.status === "Resuelta" ? "success" : detail.status === "En proceso" ? "warning" : "error"} dot>{detail.status}</Badge>
          </div>
          <p className="text-sm text-stadio-gray-dark dark:text-white/70">{detail.description}</p>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div><p className="font-bold text-stadio-gray">Recurso</p><p className="mt-0.5 text-stadio-black dark:text-white">{detail.location}</p></div>
            <div><p className="font-bold text-stadio-gray">Área</p><p className="mt-0.5 text-stadio-black dark:text-white">{INCIDENT_AREA_LABELS[getIncidentArea(detail)]}</p></div>
            <div><p className="font-bold text-stadio-gray">Fecha</p><p className="mt-0.5 text-stadio-black dark:text-white">{detail.date}</p></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prioridad">
              <Select
                value={detail.severity}
                onChange={(event) => {
                  const nextSeverity = event.target.value as IncidentSeverity;
                  updateIncidents((current) =>
                    current.map((item) =>
                      item.id === detail.id
                        ? {
                            ...item,
                            severity: nextSeverity,
                            notifyClients: derivesNotifyClients(nextSeverity, item.serviceImpact),
                          }
                        : item
                    )
                  );
                }}
              >
                {SEVERITIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select
                value={detail.status}
                onChange={(event) => setIncidentStatus(detail, event.target.value as Incident["status"])}
              >
                {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
          </div>
          {maintenance.some((record) => record.incidentId === detail.id) ? (
            <p className="rounded-xl bg-stadio-green-bg p-3 text-xs font-semibold text-stadio-green">Mantenimiento generado y vinculado.</p>
          ) : (
            detail.status !== "Resuelta" && (
              <Button variant="secondary" className="w-full" onClick={() => generateMaintenance(detail)}><Hammer size={15} /> GENERAR MANTENIMIENTO</Button>
            )
          )}
        </div>
      )}
    </Modal>
  );
}
