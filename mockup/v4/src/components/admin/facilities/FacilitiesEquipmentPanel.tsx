import { useState } from "react";
import { Eye, Pencil, Plus, Search, Tags, Wrench } from "lucide-react";
import { Card, CardBody, CardHeader } from "../../Card";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { DataTable } from "../../DataTable";
import { Field, Input, Select, Textarea } from "../../Input";
import { Modal } from "../../Modal";
import { useEquipmentState, useIncidentState, updateEquipment } from "../../../features/facilities/facilitiesStore";
import { useMaintenanceRecords } from "../../../features/facilities/maintenanceStore";
import { useFacilityCategories } from "../../../features/facilities/facilityCategories";
import { useFacilitySpaces } from "../../../features/facilities/spacesStore";
import {
  formatEquipmentDate,
  toEquipmentDateValue,
} from "../../../features/facilities/equipmentDates";
import { FacilityCategoriesModal } from "./FacilityCategoriesModal";
import { appendAudit } from "../../../features/settings/auditLog";
import { useToast } from "../../../hooks/useToast";
import { addLocalDays, toLocalDateKey } from "../../../utils/date";
import type { Equipment, EquipmentStatus } from "../../../types";

const STATUSES: EquipmentStatus[] = ["Disponible", "Mantenimiento", "Fuera de servicio", "No disponible"];

function emptyEquipment(defaultCategory = "Cardio", defaultLocation = ""): Equipment {
  return {
    id: "",
    name: "",
    type: defaultCategory,
    location: defaultLocation,
    status: "Disponible",
    lastMaintenance: "",
    nextMaintenance: "",
    description: "",
    observations: "",
  };
}

interface FacilitiesEquipmentPanelProps {
  onCreateMaintenance?: (equipment: Equipment) => void;
}

export function FacilitiesEquipmentPanel({
  onCreateMaintenance,
}: FacilitiesEquipmentPanelProps = {}) {
  const { notify } = useToast();
  const equipment = useEquipmentState();
  const incidents = useIncidentState();
  const maintenance = useMaintenanceRecords();
  const spaces = useFacilitySpaces();
  const categories = useFacilityCategories("equipment");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [location, setLocation] = useState("all");
  const [draft, setDraft] = useState<Equipment | null>(null);
  const [detail, setDetail] = useState<Equipment | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);

  const categoryOptions = [
    ...new Set([...categories, ...equipment.map((item) => item.type).filter(Boolean)]),
  ];
  const spaceOptions = [...new Set(spaces.map((space) => space.name).filter(Boolean))];
  const locations = [
    ...new Set([...spaceOptions, ...equipment.map((item) => item.location).filter(Boolean)]),
  ].sort();
  const today = toLocalDateKey(new Date());
  const upcomingLimit = toLocalDateKey(addLocalDays(new Date(), 30));
  const nextReviewValue = (item: Equipment) => toEquipmentDateValue(item.nextMaintenance);
  const isOverdue = (item: Equipment) => {
    const iso = nextReviewValue(item);
    return Boolean(iso) && iso < today;
  };
  const isUpcomingReview = (item: Equipment) => {
    const iso = nextReviewValue(item);
    return Boolean(iso) && iso >= today && iso <= upcomingLimit;
  };
  const attentionEquipment = equipment
    .filter((item) => isOverdue(item) || isUpcomingReview(item))
    .sort((a, b) => {
      const aPriority = isOverdue(a) ? 0 : 1;
      const bPriority = isOverdue(b) ? 0 : 1;
      return (
        aPriority - bPriority ||
        nextReviewValue(a).localeCompare(nextReviewValue(b)) ||
        a.name.localeCompare(b.name, "es")
      );
    });

  const filtered = equipment
    .filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((item) => type === "all" || item.type === type)
    .filter((item) => status === "all" || item.status === status)
    .filter((item) => location === "all" || item.location === location)
    .sort((a, b) => a.name.localeCompare(b.name));

  const save = () => {
    if (!draft || !draft.name.trim()) return;
    if (!draft.location || !spaceOptions.includes(draft.location)) {
      notify("Selecciona una ubicación de los espacios creados", "warning");
      return;
    }
    const normalized: Equipment = {
      ...draft,
      lastMaintenance: toEquipmentDateValue(draft.lastMaintenance),
      nextMaintenance: toEquipmentDateValue(draft.nextMaintenance) || undefined,
    };
    if (normalized.id) {
      updateEquipment((current) =>
        current.map((item) => (item.id === normalized.id ? normalized : item))
      );
    } else {
      updateEquipment((current) => [{ ...normalized, id: `eq-${Date.now()}` }, ...current]);
    }
    appendAudit("Instalaciones", `${draft.id ? "Actualización" : "Alta"} de equipamiento: ${normalized.name}.`, normalized.name);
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
          action={
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => setCategoryOpen(true)}>
                <Tags size={14} /> CATEGORÍAS
              </Button>
              <Button size="sm" onClick={() => setDraft(emptyEquipment(categories[0], spaceOptions[0]))}>
                <Plus size={14} /> Nuevo equipo
              </Button>
            </div>
          }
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
                {categoryOptions.map((item) => <option key={item} value={item}>{item}</option>)}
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
              { key: "last", header: "Último mantenimiento", render: (item) => formatEquipmentDate(item.lastMaintenance) || "—" },
              { key: "next", header: "Próxima revisión", render: (item) => formatEquipmentDate(item.nextMaintenance) || "—" },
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

      <Card>
        <CardHeader title="Equipos que requieren atención" subtitle="Con revisión vencida o próxima en los próximos 30 días" />
        <CardBody className="space-y-2">
          {attentionEquipment.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              No hay equipos pendientes de mantenimiento.
            </p>
          ) : (
            attentionEquipment.map((item) => {
              const overdueItem = isOverdue(item);
              const nextReview = formatEquipmentDate(item.nextMaintenance);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                    overdueItem
                      ? "border-stadio-red/30 bg-stadio-red/5 dark:border-red-900/50 dark:bg-red-950/10"
                      : "border-gray-100 dark:border-white/10"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-stadio-black dark:text-white">
                      {item.name}
                      {overdueItem && <Badge variant="error">Revisión vencida</Badge>}
                    </p>
                    <p className="mt-0.5 text-xs text-stadio-gray">
                      {item.type} · {item.location || "Sin ubicación"}
                      {nextReview ? ` · Próxima revisión: ${nextReview}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onCreateMaintenance && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onCreateMaintenance(item)}
                      >
                        <Wrench size={14} /> Crear mantenimiento
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id ? "Editar equipo" : "Nuevo equipo"}>
        {draft && (
          <div className="space-y-3">
            <Field label="Nombre"><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Categoría"><Select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })}>{categoryOptions.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
              <Field label="Estado"><Select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as EquipmentStatus })}>{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
              <Field label="Ubicación">
                <Select
                  value={spaceOptions.includes(draft.location) ? draft.location : ""}
                  onChange={(event) => setDraft({ ...draft, location: event.target.value })}
                >
                  <option value="">Selecciona un espacio</option>
                  {spaceOptions.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Último mantenimiento">
                <Input
                  type="date"
                  value={toEquipmentDateValue(draft.lastMaintenance)}
                  onChange={(event) => setDraft({ ...draft, lastMaintenance: event.target.value })}
                />
              </Field>
              <Field label="Próxima revisión">
                <Input
                  type="date"
                  value={toEquipmentDateValue(draft.nextMaintenance)}
                  onChange={(event) => setDraft({ ...draft, nextMaintenance: event.target.value })}
                />
              </Field>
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

      {categoryOpen && (
        <FacilityCategoriesModal
          kind="equipment"
          onClose={() => setCategoryOpen(false)}
          onCategoryDeleted={(label) => {
            if (type === label) setType("all");
          }}
        />
      )}
    </>
  );
}
