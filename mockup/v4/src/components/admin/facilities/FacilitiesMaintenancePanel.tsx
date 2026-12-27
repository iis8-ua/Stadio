import { useState } from "react";
import { CheckCircle2, Pencil, Plus, Search, Wrench } from "lucide-react";
import { Card, CardBody, CardHeader } from "../../Card";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { EmptyState } from "../../EmptyState";
import { Field, Input, Select, Textarea } from "../../Input";
import { Modal } from "../../Modal";
import { useEquipmentState, updateEquipment } from "../../../features/facilities/facilitiesStore";
import { useFacilitySpaces, updateFacilitySpaceStatus } from "../../../features/facilities/spacesStore";
import { addMaintenanceRecord, updateMaintenanceRecord, useMaintenanceRecords } from "../../../features/facilities/maintenanceStore";
import { appendAudit } from "../../../features/settings/auditLog";
import type { MaintenanceKind, MaintenanceRecord, MaintenanceStatus } from "../../../types";

const STATUSES: MaintenanceStatus[] = ["Pendiente", "En proceso", "Completado"];
const KINDS: MaintenanceKind[] = ["Preventivo", "Correctivo"];

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function FacilitiesMaintenancePanel({
  prefillEquipmentId = null,
}: {
  prefillEquipmentId?: string | null;
} = {}) {
  const equipment = useEquipmentState();
  const spaces = useFacilitySpaces();
  const records = useMaintenanceRecords();
  const [query, setQuery] = useState("");
  const [resource, setResource] = useState("all");
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [draft, setDraft] = useState<MaintenanceRecord | null>(() => {
    if (!prefillEquipmentId) return null;
    const item = equipment.find((equipmentItem) => equipmentItem.id === prefillEquipmentId);
    if (!item) return null;
    return {
      id: "",
      resourceId: item.id,
      resourceName: item.name,
      resourceType: "Equipamiento",
      kind: item.status === "Mantenimiento" ? "Preventivo" : "Correctivo",
      description: "",
      date: today(),
      nextReview: item.nextMaintenance ?? "",
      responsible: "Mantenimiento",
      status: "Pendiente",
      observations: "",
    };
  });

  const resources = [
    ...equipment.map((item) => ({ id: item.id, name: item.name, type: "Equipamiento" as const })),
    ...spaces.map((space) => ({ id: space.id, name: space.name, type: "Espacio" as const })),
  ];

  const filtered = records
    .filter((record) => record.description.toLowerCase().includes(query.trim().toLowerCase()) || record.resourceName.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((record) => resource === "all" || `${record.resourceType}:${record.resourceId}` === resource)
    .filter((record) => kind === "all" || record.kind === kind)
    .filter((record) => status === "all" || record.status === status)
    .filter((record) => !from || record.date >= from)
    .filter((record) => !to || record.date <= to);

  const create = () => {
    const first = resources[0];
    setDraft({
      id: "",
      resourceId: first?.id ?? "",
      resourceName: first?.name ?? "",
      resourceType: first?.type ?? "Equipamiento",
      kind: "Preventivo",
      description: "",
      date: today(),
      nextReview: "",
      responsible: "",
      status: "Pendiente",
      observations: "",
    });
  };

  const save = () => {
    if (!draft || !draft.description.trim() || !draft.resourceId) return;
    if (draft.id) updateMaintenanceRecord(draft);
    else addMaintenanceRecord({ ...draft, id: `maint-${Date.now()}` });
    appendAudit("Instalaciones", `${draft.id ? "Actualización" : "Alta"} de mantenimiento de ${draft.resourceName}.`, draft.resourceName);
    setDraft(null);
  };

  const complete = (record: MaintenanceRecord) => {
    updateMaintenanceRecord({ ...record, status: "Completado", observations: record.observations || "Trabajo completado." });
    appendAudit("Instalaciones", `Mantenimiento completado: ${record.resourceName}.`, record.resourceName);
    if (record.resourceType === "Equipamiento") {
      updateEquipment((current) => current.map((item) => item.id === record.resourceId ? { ...item, status: item.status === "Mantenimiento" ? "Disponible" : item.status, lastMaintenance: record.date, nextMaintenance: record.nextReview || item.nextMaintenance } : item));
    } else if (spaces.find((space) => space.id === record.resourceId)?.status === "Mantenimiento") {
      updateFacilitySpaceStatus(record.resourceId, "Disponible");
    }
  };

  return (
    <>
      <Card>
        <CardHeader title="Mantenimiento" subtitle={`${records.filter((record) => record.status !== "Completado").length} registros pendientes`} action={<Button size="sm" onClick={create}><Plus size={14} /> Nuevo mantenimiento</Button>} />
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="relative self-end">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar mantenimiento..." className="pl-9" aria-label="Buscar mantenimientos" />
            </div>
            <Field label="Recurso">
              <Select value={resource} onChange={(event) => setResource(event.target.value)} aria-label="Filtrar mantenimientos por recurso">
                <option value="all">Todos</option>
                {resources.map((item) => <option key={`${item.type}:${item.id}`} value={`${item.type}:${item.id}`}>{item.name}</option>)}
              </Select>
            </Field>
            <Field label="Tipo"><Select value={kind} onChange={(event) => setKind(event.target.value)}><option value="all">Todos</option>{KINDS.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
            <Field label="Estado"><Select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Todos</option>{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
            <Field label="Desde"><Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></Field>
            <Field label="Hasta"><Input type="date" value={to} onChange={(event) => setTo(event.target.value)} /></Field>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="No hay mantenimientos" message="Crea un registro o cambia los filtros seleccionados." />
          ) : (
            <div className="space-y-2">
              {filtered.map((record) => (
                <div key={record.id} className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-bold text-stadio-black dark:text-white">{record.resourceName} · {record.kind}</p>
                    <p className="mt-0.5 text-xs text-stadio-gray">{record.date} · {record.responsible || "Sin responsable"}</p>
                    <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">{record.description}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={record.status === "Completado" ? "success" : record.status === "En proceso" ? "warning" : "neutral"} dot>{record.status}</Badge>
                    {record.status !== "Completado" && (
                      <Button size="sm" variant="secondary" onClick={() => complete(record)}><CheckCircle2 size={14} /> Completar</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setDraft(record)} aria-label="Editar mantenimiento"><Pencil size={14} /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Editar mantenimiento" : "Nuevo mantenimiento"}>
        {draft && (
          <div className="space-y-3">
            <Field label="Recurso">
              <Select
                value={`${draft.resourceType}:${draft.resourceId}`}
                onChange={(event) => {
                  const [resourceType, resourceId] = event.target.value.split(":");
                  const resource = resources.find((item) => item.type === resourceType && item.id === resourceId);
                  if (resource) setDraft({ ...draft, resourceType: resource.type, resourceId: resource.id, resourceName: resource.name });
                }}
              >
                {resources.map((resource) => <option key={`${resource.type}:${resource.id}`} value={`${resource.type}:${resource.id}`}>{resource.type} · {resource.name}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo"><Select value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value as MaintenanceKind })}>{KINDS.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
              <Field label="Estado"><Select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as MaintenanceStatus })}>{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
              <Field label="Fecha"><Input type="date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></Field>
              <Field label="Próxima revisión"><Input type="date" value={draft.nextReview ?? ""} onChange={(event) => setDraft({ ...draft, nextReview: event.target.value })} /></Field>
              <Field label="Responsable"><Input value={draft.responsible ?? ""} onChange={(event) => setDraft({ ...draft, responsible: event.target.value })} /></Field>
            </div>
            <Field label="Descripción"><Textarea rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
            <Field label="Observaciones"><Textarea rows={2} value={draft.observations ?? ""} onChange={(event) => setDraft({ ...draft, observations: event.target.value })} /></Field>
            <Button className="w-full" onClick={save}><Wrench size={15} /> GUARDAR MANTENIMIENTO</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
