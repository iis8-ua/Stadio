import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, Hammer, Plus, Search } from "lucide-react";
import { Card, CardBody, CardHeader } from "../../Card";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { EmptyState } from "../../EmptyState";
import { Field, Input, Select, Textarea } from "../../Input";
import { Modal } from "../../Modal";
import { AdminIncidentDetailModal } from "./AdminIncidentDetailModal";
import { useEquipmentState, useIncidentState, updateIncidents } from "../../../features/facilities/facilitiesStore";
import { useFacilitySpaces } from "../../../features/facilities/spacesStore";
import { addMaintenanceRecord, useMaintenanceRecords } from "../../../features/facilities/maintenanceStore";
import {
  INCIDENT_AUDIENCE_LABELS,
  INCIDENT_AREAS,
  INCIDENT_AREA_LABELS,
  derivesNotifyClients,
  getIncidentArea,
  inferIncidentArea,
  recipientsForArea,
  severityVariant,
} from "../../../features/facilities/incidents";
import { appendAudit } from "../../../features/settings/auditLog";
import type { Incident, IncidentArea, IncidentSeverity } from "../../../types";

const SEVERITIES: IncidentSeverity[] = ["Baja", "Media", "Alta", "Crítica"];
const STATUSES: Incident["status"][] = ["Abierta", "En proceso", "Resuelta"];

function todayText(): string {
  return new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

let idSequence = 0;
function nextId(prefix: string): string {
  idSequence += 1;
  return `${prefix}-${idSequence}`;
}

export function FacilitiesIncidentsPanel() {
  const equipment = useEquipmentState();
  const spaces = useFacilitySpaces();
  const incidents = useIncidentState();
  const maintenance = useMaintenanceRecords();
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState("all");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [area, setArea] = useState<IncidentArea>("general");
  const [newSeverity, setNewSeverity] = useState<IncidentSeverity>("Media");
  const [serviceImpact, setServiceImpact] = useState(false);
  const [safety, setSafety] = useState(false);

  const resources = useMemo(
    () => [
      ...equipment.map((item) => ({ id: item.id, name: item.name, category: "Equipamiento" })),
      ...spaces.map((space) => ({ id: space.id, name: space.name, category: space.category })),
    ],
    [equipment, spaces]
  );
  const categories = [...new Set(resources.map((resource) => resource.category))].sort();

  const resourceFor = (incident: Incident) => {
    const equipmentMatch = equipment.find((item) => item.name === incident.location);
    if (equipmentMatch) return { id: equipmentMatch.id, name: equipmentMatch.name, type: "Equipamiento" as const };
    const spaceMatch = spaces.find((item) => item.name === incident.location);
    if (spaceMatch) return { id: spaceMatch.id, name: spaceMatch.name, type: "Espacio" as const };
    return { id: `incident-location-${incident.id}`, name: incident.location, type: "Espacio" as const };
  };

  const filtered = incidents
    .filter((incident) => incident.title.toLowerCase().includes(query.trim().toLowerCase()) || incident.location.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((incident) => severity === "all" || incident.severity === severity)
    .filter((incident) => status === "all" || incident.status === status)
    .filter((incident) => {
      if (category === "all") return true;
      return resourceFor(incident)
        ? resourceFor(incident).type === "Equipamiento"
          ? category === "Equipamiento"
          : spaces.find((space) => space.name === incident.location)?.category === category
        : false;
    });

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

  const createRecipients = recipientsForArea(
    area,
    derivesNotifyClients(newSeverity, serviceImpact)
  );

  const createIncident = () => {
    if (!title.trim() || !location) return;
    const incident: Incident = {
      id: nextId("incident"),
      title: title.trim(),
      description: description.trim(),
      location,
      area,
      status: "Abierta",
      date: todayText(),
      severity: newSeverity,
      serviceImpact,
      notifyClients: derivesNotifyClients(newSeverity, serviceImpact),
      safety,
    };
    updateIncidents((current) => [incident, ...current]);
    appendAudit(
      "Incidencias",
      `Registro de incidencia: ${incident.title} (${INCIDENT_AREA_LABELS[getIncidentArea(incident)]}).`,
      incident.location
    );
    setCreateOpen(false);
    setTitle("");
    setDescription("");
    setLocation("");
    setArea("general");
    setNewSeverity("Media");
    setServiceImpact(false);
    setSafety(false);
  };

  const generateMaintenance = (incident: Incident) => {
    if (maintenance.some((record) => record.incidentId === incident.id)) return;
    const resource = resourceFor(incident);
    addMaintenanceRecord({
      id: nextId("maint"),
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
    <>
      <Card>
        <CardHeader
          title="Incidencias"
          subtitle={`${incidents.filter((incident) => incident.status !== "Resuelta").length} abiertas`}
          action={<Button size="sm" onClick={() => setCreateOpen(true)}><Plus size={14} /> Reportar incidencia</Button>}
        />
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative self-end xl:col-span-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar incidencia..." className="pl-9" aria-label="Buscar incidencias" />
            </div>
            <Field label="Prioridad"><Select value={severity} onChange={(event) => setSeverity(event.target.value)}><option value="all">Todas</option>{SEVERITIES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
            <Field label="Estado"><Select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Todos</option>{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
            <Field label="Categoría"><Select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Todas</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="Sin incidencias" message="No hay incidencias con los filtros seleccionados." />
          ) : (
            <div className="space-y-2">
              {filtered.map((incident) => {
                const linked = maintenance.some((record) => record.incidentId === incident.id);
                return (
                  <div key={incident.id} className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stadio-black dark:text-white">{incident.title}</p>
                      <p className="mt-0.5 text-xs text-stadio-gray">{incident.location} · {incident.date}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-stadio-gray-dark dark:text-white/60">{incident.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{INCIDENT_AREA_LABELS[getIncidentArea(incident)]}</Badge>
                      <Badge variant={severityVariant(incident.severity)}>{incident.severity}</Badge>
                      <Badge variant={incident.status === "Resuelta" ? "success" : incident.status === "En proceso" ? "warning" : "error"} dot>{incident.status}</Badge>
                      <Button size="sm" variant="secondary" onClick={() => setDetailId(incident.id)}><Eye size={14} /> Ver</Button>
                      {!linked && incident.status !== "Resuelta" && (
                        <Button size="sm" variant="secondary" onClick={() => generateMaintenance(incident)}><Hammer size={14} /> Mantenimiento</Button>
                      )}
                      {incident.status !== "Resuelta" && (
                        <Button size="sm" variant="secondary" onClick={() => setIncidentStatus(incident, "Resuelta")}><CheckCircle2 size={14} /> Resolver</Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Reportar incidencia">
        <div className="space-y-3">
          <Field label="Título"><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
          <Field label="Recurso afectado">
            <Select
              value={location}
              onChange={(event) => {
                const nextLocation = event.target.value;
                setLocation(nextLocation);
                setArea(inferIncidentArea(nextLocation));
              }}
            >
              <option value="">Selecciona un recurso</option>
              {resources.map((resource) => <option key={`${resource.category}-${resource.id}`} value={resource.name}>{resource.category} · {resource.name}</option>)}
            </Select>
          </Field>
          <Field label="Área responsable">
            <Select value={area} onChange={(event) => setArea(event.target.value as IncidentArea)}>
              {INCIDENT_AREAS.map((item) => (
                <option key={item} value={item}>{INCIDENT_AREA_LABELS[item]}</option>
              ))}
            </Select>
          </Field>
          <Field label="Descripción"><Textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
          <Field label="Prioridad"><Select value={newSeverity} onChange={(event) => setNewSeverity(event.target.value as IncidentSeverity)}>{SEVERITIES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
          <label className="flex items-start gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10">
            <input
              type="checkbox"
              checked={serviceImpact}
              onChange={(event) => setServiceImpact(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
            />
            <span className="text-xs text-stadio-gray-dark dark:text-white/70">
              <span className="block font-bold text-stadio-black dark:text-white">Afecta al servicio o impide el uso</span>
              Rotura, cierre de zona o instalación fuera de servicio.
            </span>
          </label>
          <label className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
            <input
              type="checkbox"
              checked={safety}
              onChange={(event) => setSafety(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
            />
            <span className="text-xs text-stadio-gray-dark dark:text-white/70">
              <span className="block font-bold text-stadio-black dark:text-white">Incidencia de seguridad</span>
              Existe riesgo para personas o equipamiento.
            </span>
          </label>
          <div className="rounded-xl border border-blue-100 bg-stadio-blue-bg/60 p-3 text-xs text-stadio-gray-dark dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-white/60">
            Se notificará a:{" "}
            <span className="font-semibold">
              {createRecipients.map((recipient) => INCIDENT_AUDIENCE_LABELS[recipient]).join(", ")}
            </span>
            . Los clientes solo reciben avisos graves que afectan al servicio.
          </div>
          <Button className="w-full" onClick={createIncident}><AlertTriangle size={15} /> REGISTRAR INCIDENCIA</Button>
        </div>
      </Modal>

      <AdminIncidentDetailModal
        incidentId={detailId}
        onClose={() => setDetailId(null)}
      />
    </>
  );
}
