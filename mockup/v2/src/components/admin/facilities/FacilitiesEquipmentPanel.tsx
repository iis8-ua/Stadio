import { useState } from "react";
import { Eye, Pencil, Plus, Search, Wrench } from "lucide-react";
import { Card, CardBody, CardHeader } from "../../Card";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { DataTable } from "../../DataTable";
import { Field, Input, Select, Textarea } from "../../Input";
import { Modal } from "../../Modal";
import { useEquipmentState, useIncidentState, updateEquipment } from "../../../features/facilities/facilitiesStore";
import { useMaintenanceRecords } from "../../../features/facilities/maintenanceStore";
import { appendAudit } from "../../../features/settings/auditLog";
import type { Equipment, EquipmentStatus } from "../../../types";

const TYPES = [
  "Máquinas de musculación",
  "Equipamiento cardiovascular",
  "Pesas y mancuernas",
  "Bancos y soportes",
  "Material deportivo",
  "Otros",
  "Cardio",
  "Máquina",
  "Banco",
  "Libre",
  "Musculación",
  "Estiramientos",
];
const STATUSES: EquipmentStatus[] = ["Disponible", "Mantenimiento", "Fuera de servicio", "No disponible"];

function emptyEquipment(): Equipment {
  return {
    id: "",
    name: "",
    type: "Cardio",
    location: "",
    status: "Disponible",
    lastMaintenance: "",
    nextMaintenance: "",
    description: "",
    observations: "",
  };
}

export function FacilitiesEquipmentPanel() {
  const equipment = useEquipmentState();
  const incidents = useIncidentState();
  const maintenance = useMaintenanceRecords();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [location, setLocation] = useState("all");
  const [draft, setDraft] = useState<Equipment | null>(null);
  const [detail, setDetail] = useState<Equipment | null>(null);

  const locations = [...new Set(equipment.map((item) => item.location).filter(Boolean))].sort();
  const filtered = equipment
    .filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((item) => type === "all" || item.type === type)
    .filter((item) => status === "all" || item.status === status)
    .filter((item) => location === "all" || item.location === location)
    .sort((a, b) => a.name.localeCompare(b.name));

  const save = () => {
    if (!draft || !draft.name.trim()) return;
    if (draft.id) {
      updateEquipment((current) => current.map((item) => (item.id === draft.id ? draft : item)));
    } else {
      updateEquipment((current) => [{ ...draft, id: `eq-${Date.now()}` }, ...current]);
    }
    appendAudit("Instalaciones", `${draft.id ? "Actualización" : "Alta"} de equipamiento: ${draft.name}.`, draft.name);
    setDraft(null);
  };

  const history = detail
    ? maintenance.filter((record) => record.resourceType === "Equipamiento" && record.resourceId === detail.id)
    : [];
  const relatedIncidents = detail
    ? incidents.filter((incident) => incident.location === detail.name)
    : [];

  return (
    <>
      <Card>
        <CardHeader
          title="Equipamiento"
          subtitle={`${equipment.length} recursos registrados`}
          action={<Button size="sm" onClick={() => setDraft(emptyEquipment())}><Plus size={14} /> Nuevo equipo</Button>}
        />
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative self-end xl:col-span-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar equipo..." className="pl-9" aria-label="Buscar equipamiento" />
            </div>
            <Field label="Categoría">
              <Select value={type} onChange={(event) => setType(event.target.value)}>
                <option value="all">Todas</option>
                {TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="Ubicación">
              <Select value={location} onChange={(event) => setLocation(event.target.value)}>
                <option value="all">Todas</option>
                {locations.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">Todos</option>
                {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
          </div>

          <DataTable<Equipment>
            columns={[
              {
                key: "name",
                header: "Equipo",
                render: (item) => (
                  <div>
                    <p className="font-bold text-stadio-black dark:text-white">{item.name}</p>
                    <p className="text-xs text-stadio-gray">{item.type}</p>
                  </div>
                ),
              },
              { key: "location", header: "Ubicación", render: (item) => item.location || "—" },
              {
                key: "status",
                header: "Estado",
                render: (item) => <Badge variant={item.status === "Disponible" ? "success" : item.status === "Mantenimiento" ? "warning" : "error"} dot>{item.status}</Badge>,
              },
              { key: "last", header: "Último mantenimiento", render: (item) => item.lastMaintenance || "—" },
              { key: "next", header: "Próxima revisión", render: (item) => item.nextMaintenance || "—" },
              {
                key: "actions",
                header: "Acciones",
                render: (item) => (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setDetail(item)} aria-label="Ver equipo"><Eye size={15} /></Button>
                    <Button variant="ghost" size="sm" onClick={() => setDraft(item)} aria-label="Editar equipo"><Pencil size={15} /></Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        updateEquipment((current) =>
                          current.map((equipmentItem) =>
                            equipmentItem.id === item.id
                              ? {
                                  ...equipmentItem,
                                  status:
                                    equipmentItem.status === "Disponible"
                                      ? "Mantenimiento"
                                      : "Disponible",
                                }
                              : equipmentItem
                          )
                        )
                      }
                      aria-label="Cambiar estado"
                    >
                      <Wrench size={15} />
                    </Button>
                  </div>
                ),
              },
            ]}
            rows={filtered}
            emptyText="No hay equipamiento con esos filtros."
          />
        </CardBody>
      </Card>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Editar equipo" : "Nuevo equipo"}>
        {draft && (
          <div className="space-y-3">
            <Field label="Nombre"><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Categoría"><Select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}>{TYPES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
              <Field label="Estado"><Select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as EquipmentStatus })}>{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
              <Field label="Ubicación"><Input value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} /></Field>
              <Field label="Último mantenimiento"><Input value={draft.lastMaintenance} onChange={(event) => setDraft({ ...draft, lastMaintenance: event.target.value })} placeholder="DD Mmm AAAA" /></Field>
              <Field label="Próxima revisión"><Input value={draft.nextMaintenance ?? ""} onChange={(event) => setDraft({ ...draft, nextMaintenance: event.target.value })} placeholder="DD Mmm AAAA" /></Field>
            </div>
            <Field label="Descripción"><Textarea rows={2} value={draft.description ?? ""} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
            <Field label="Observaciones"><Textarea rows={2} value={draft.observations ?? ""} onChange={(event) => setDraft({ ...draft, observations: event.target.value })} /></Field>
            <Button className="w-full" onClick={save}>GUARDAR EQUIPO</Button>
          </div>
        )}
      </Modal>

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.name ?? "Equipo"}>
        {detail && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{detail.name}</p>
                <p className="text-xs text-stadio-gray">{detail.type} · {detail.location || "Sin ubicación"}</p>
              </div>
              <Badge variant={detail.status === "Disponible" ? "success" : detail.status === "Mantenimiento" ? "warning" : "error"} dot>{detail.status}</Badge>
            </div>
            {detail.description && <p className="text-sm text-stadio-gray-dark dark:text-white/70">{detail.description}</p>}
            {detail.observations && (
              <p className="rounded-lg bg-stadio-gray-light p-2 text-xs text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
                {detail.observations}
              </p>
            )}
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Historial de mantenimiento</p>
              {history.length === 0 ? <p className="text-sm text-stadio-gray">Sin mantenimientos registrados.</p> : history.map((record) => (
                <div key={record.id} className="mb-1 rounded-lg border border-gray-100 p-2 text-xs dark:border-white/10">
                  {record.date} · {record.kind} · {record.status} · {record.description}
                </div>
              ))}
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Incidencias relacionadas</p>
              {relatedIncidents.length === 0 ? <p className="text-sm text-stadio-gray">Sin incidencias.</p> : relatedIncidents.map((incident) => (
                <div key={incident.id} className="mb-1 rounded-lg border border-gray-100 p-2 text-xs dark:border-white/10">
                  {incident.title} · {incident.status}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
