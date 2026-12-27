import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Field, Input, Select, Textarea } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { StatCard } from "../../components/StatCard";
import { findEmployeeById } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import {
  updateEquipment,
  useEquipmentState,
} from "../../features/facilities/facilitiesStore";
import {
  addMaintenanceRecord,
  updateMaintenanceRecord,
  useMaintenanceRecords,
} from "../../features/facilities/maintenanceStore";
import {
  formatEquipmentDate,
  toEquipmentDateValue,
} from "../../features/facilities/equipmentDates";
import { appendAudit } from "../../features/settings/auditLog";
import { useToast } from "../../hooks/useToast";
import { addLocalDays, toLocalDateKey } from "../../utils/date";
import type {
  Equipment,
  MaintenanceKind,
  MaintenanceRecord,
  MaintenanceStatus,
} from "../../types";

const STATUSES: MaintenanceStatus[] = ["Pendiente", "En proceso", "Completado"];
const KINDS: MaintenanceKind[] = ["Preventivo", "Correctivo"];

function todayKey(): string {
  return toLocalDateKey(new Date());
}

let maintenanceSequence = 0;

function newMaintenanceId(): string {
  maintenanceSequence += 1;
  return `maint-${Date.now()}-${maintenanceSequence}`;
}

function isOverdue(equipment: Equipment): boolean {
  const iso = toEquipmentDateValue(equipment.nextMaintenance);
  return Boolean(iso) && iso < todayKey();
}

function isUpcomingReview(equipment: Equipment): boolean {
  const iso = toEquipmentDateValue(equipment.nextMaintenance);
  if (!iso) return false;
  const today = todayKey();
  const limit = toLocalDateKey(addLocalDays(new Date(), 30));
  return iso >= today && iso <= limit;
}

function statusVariant(status: MaintenanceStatus): "neutral" | "warning" | "success" {
  if (status === "Completado") return "success";
  if (status === "En proceso") return "warning";
  return "neutral";
}

export function MaintenanceEquipmentPage() {
  const { maintenanceEmployeeId } = useAuth();
  const { notify } = useToast();
  const employee = findEmployeeById(maintenanceEmployeeId ?? "emp13");
  const equipment = useEquipmentState();
  const allRecords = useMaintenanceRecords();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | MaintenanceStatus>("all");
  const [kindFilter, setKindFilter] = useState<"all" | MaintenanceKind>("all");
  const [equipmentFilter, setEquipmentFilter] = useState("all");
  const [draft, setDraft] = useState<MaintenanceRecord | null>(null);

  const equipmentRecords = useMemo(
    () => allRecords.filter((record) => record.resourceType === "Equipamiento"),
    [allRecords]
  );

  const openRecordEquipmentIds = new Set(
    equipmentRecords
      .filter((record) => record.status !== "Completado")
      .map((record) => record.resourceId)
  );

  const attentionEquipment = equipment
    .filter(
      (item) =>
        item.status === "Mantenimiento" ||
        isOverdue(item) ||
        isUpcomingReview(item) ||
        openRecordEquipmentIds.has(item.id)
    )
    .sort((a, b) => {
      const aPriority = a.status === "Mantenimiento" || isOverdue(a) ? 0 : 1;
      const bPriority = b.status === "Mantenimiento" || isOverdue(b) ? 0 : 1;
      return aPriority - bPriority || a.name.localeCompare(b.name, "es");
    });

  const filteredRecords = equipmentRecords
    .filter((record) => {
      const text = `${record.resourceName} ${record.description} ${record.responsible ?? ""}`.toLowerCase();
      if (query.trim() && !text.includes(query.trim().toLowerCase())) return false;
      if (statusFilter !== "all" && record.status !== statusFilter) return false;
      if (kindFilter !== "all" && record.kind !== kindFilter) return false;
      if (equipmentFilter !== "all" && record.resourceId !== equipmentFilter) return false;
      return true;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const inMaintenance = equipment.filter((item) => item.status === "Mantenimiento").length;
  const overdue = equipment.filter(isOverdue).length;
  const pendingRecords = equipmentRecords.filter((record) => record.status === "Pendiente").length;
  const inProgressRecords = equipmentRecords.filter((record) => record.status === "En proceso").length;

  const openNew = (target?: Equipment) => {
    const item = target ?? equipment[0];
    setDraft({
      id: "",
      resourceId: item?.id ?? "",
      resourceName: item?.name ?? "",
      resourceType: "Equipamiento",
      kind: "Preventivo",
      description: "",
      date: todayKey(),
      nextReview: toEquipmentDateValue(item?.nextMaintenance),
      responsible: employee?.name ?? "Mantenimiento",
      status: "Pendiente",
      observations: "",
    });
  };

  const applyCompletion = (record: MaintenanceRecord) => {
    if (record.resourceType !== "Equipamiento") return;
    updateEquipment((current) =>
      current.map((item) =>
        item.id === record.resourceId
          ? {
              ...item,
              status: item.status === "Mantenimiento" ? "Disponible" : item.status,
              lastMaintenance: record.date,
              nextMaintenance: record.nextReview || item.nextMaintenance,
            }
          : item
      )
    );
  };

  const save = () => {
    if (!draft || !draft.description.trim() || !draft.resourceId) {
      notify("Selecciona un equipo e indica una descripción del mantenimiento", "warning");
      return;
    }
    const normalized: MaintenanceRecord = {
      ...draft,
      description: draft.description.trim(),
      date: toEquipmentDateValue(draft.date) || todayKey(),
      nextReview: toEquipmentDateValue(draft.nextReview) || undefined,
      responsible: draft.responsible?.trim() ?? "",
      observations: draft.observations?.trim() ?? "",
    };
    const existing = draft.id
      ? equipmentRecords.find((record) => record.id === draft.id)
      : undefined;
    if (existing) {
      updateMaintenanceRecord(normalized);
      if (normalized.status === "Completado" && existing.status !== "Completado") {
        applyCompletion(normalized);
      }
    } else {
      addMaintenanceRecord({ ...normalized, id: newMaintenanceId() });
    }
    appendAudit(
      "Instalaciones",
      `${existing ? "Actualización" : "Alta"} de mantenimiento de ${normalized.resourceName}.`,
      normalized.resourceName,
      employee?.name ?? "Mantenimiento"
    );
    notify(existing ? "Mantenimiento actualizado" : "Mantenimiento creado", "success");
    setDraft(null);
  };

  const startRecord = (record: MaintenanceRecord) => {
    updateMaintenanceRecord({ ...record, status: "En proceso" });
    updateEquipment((current) =>
      current.map((item) =>
        item.id === record.resourceId && item.status === "Disponible"
          ? { ...item, status: "Mantenimiento" }
          : item
      )
    );
    appendAudit(
      "Instalaciones",
      `Mantenimiento iniciado: ${record.resourceName}.`,
      record.resourceName,
      employee?.name ?? "Mantenimiento"
    );
    notify("Mantenimiento iniciado", "success");
  };

  const completeRecord = (record: MaintenanceRecord) => {
    const completed: MaintenanceRecord = {
      ...record,
      status: "Completado",
      observations: record.observations || "Trabajo completado.",
    };
    updateMaintenanceRecord(completed);
    applyCompletion(completed);
    appendAudit(
      "Instalaciones",
      `Mantenimiento completado: ${record.resourceName}.`,
      record.resourceName,
      employee?.name ?? "Mantenimiento"
    );
    notify("Mantenimiento completado", "success");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Mantenimiento de equipos
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Gestiona revisiones preventivas y reparaciones del equipamiento.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Equipos en mantenimiento"
          value={String(inMaintenance)}
          description="Estado actual del equipamiento"
          icon={<Wrench size={19} />}
        />
        <StatCard
          label="Revisiones vencidas"
          value={String(overdue)}
          description="Próxima revisión anterior a hoy"
          icon={<AlertTriangle size={19} />}
        />
        <StatCard
          label="Mantenimientos pendientes"
          value={String(pendingRecords)}
          description="Registros sin iniciar"
          icon={<Clock size={19} />}
        />
        <StatCard
          label="En proceso"
          value={String(inProgressRecords)}
          description="Trabajos en curso"
          icon={<CheckCircle2 size={19} />}
        />
      </div>

      <Card>
        <CardHeader
          title="Equipos que requieren atención"
          subtitle="En mantenimiento, con revisión vencida/próxima o con trabajo abierto"
        />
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
                    <Badge
                      variant={
                        item.status === "Disponible"
                          ? "success"
                          : item.status === "Mantenimiento"
                            ? "warning"
                            : "error"
                      }
                      dot
                    >
                      {item.status}
                    </Badge>
                    <Button variant="secondary" size="sm" onClick={() => openNew(item)}>
                      <Plus size={14} /> Registrar mantenimiento
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Registros de mantenimiento"
          subtitle={`${filteredRecords.length} ${filteredRecords.length === 1 ? "registro" : "registros"} de equipos`}
          action={
            <Button size="sm" onClick={() => openNew()}>
              <Plus size={14} /> Nuevo mantenimiento
            </Button>
          }
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative self-end">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar mantenimiento..."
                className="pl-9"
                aria-label="Buscar mantenimientos"
              />
            </div>
            <Field label="Equipo">
              <Select value={equipmentFilter} onChange={(event) => setEquipmentFilter(event.target.value)}>
                <option value="all">Todos los equipos</option>
                {equipment.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Tipo">
              <Select
                value={kindFilter}
                onChange={(event) => setKindFilter(event.target.value as "all" | MaintenanceKind)}
              >
                <option value="all">Todos</option>
                {KINDS.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as "all" | MaintenanceStatus)}
              >
                <option value="all">Todos</option>
                {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </Field>
          </div>

          {filteredRecords.length === 0 ? (
            <EmptyState
              title="Sin mantenimientos"
              message="Crea un mantenimiento o cambia los filtros seleccionados."
            />
          ) : (
            <div className="space-y-2">
              {filteredRecords.map((record) => (
                <div
                  key={record.id}
                  className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stadio-black dark:text-white">
                      {record.resourceName} · {record.kind}
                    </p>
                    <p className="mt-0.5 text-xs text-stadio-gray">
                      {formatEquipmentDate(record.date) || record.date} · {record.responsible || "Sin responsable"}
                      {record.nextReview ? ` · Próxima: ${formatEquipmentDate(record.nextReview)}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                      {record.description}
                    </p>
                    {record.observations && (
                      <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                        {record.observations}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusVariant(record.status)} dot>{record.status}</Badge>
                    {record.status === "Pendiente" && (
                      <Button size="sm" variant="secondary" onClick={() => startRecord(record)}>
                        Iniciar
                      </Button>
                    )}
                    {record.status !== "Completado" && (
                      <Button size="sm" variant="secondary" onClick={() => completeRecord(record)}>
                        <CheckCircle2 size={14} /> Completar
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDraft({ ...record })}
                      aria-label="Editar mantenimiento"
                    >
                      <Pencil size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        open={draft !== null}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Editar mantenimiento" : "Nuevo mantenimiento"}
      >
        {draft && (
          <div className="space-y-3">
            <Field label="Equipo">
              <Select
                value={draft.resourceId}
                onChange={(event) => {
                  const item = equipment.find((equipmentItem) => equipmentItem.id === event.target.value);
                  if (!item) return;
                  setDraft({
                    ...draft,
                    resourceId: item.id,
                    resourceName: item.name,
                    nextReview: draft.id ? draft.nextReview : toEquipmentDateValue(item.nextMaintenance),
                  });
                }}
              >
                {equipment.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipo">
                <Select
                  value={draft.kind}
                  onChange={(event) => setDraft({ ...draft, kind: event.target.value as MaintenanceKind })}
                >
                  {KINDS.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Estado">
                <Select
                  value={draft.status}
                  onChange={(event) => setDraft({ ...draft, status: event.target.value as MaintenanceStatus })}
                >
                  {STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Fecha">
                <Input
                  type="date"
                  value={toEquipmentDateValue(draft.date)}
                  onChange={(event) => setDraft({ ...draft, date: event.target.value })}
                />
              </Field>
              <Field label="Próxima revisión">
                <Input
                  type="date"
                  value={toEquipmentDateValue(draft.nextReview)}
                  onChange={(event) => setDraft({ ...draft, nextReview: event.target.value })}
                />
              </Field>
              <Field label="Responsable">
                <Input
                  value={draft.responsible ?? ""}
                  onChange={(event) => setDraft({ ...draft, responsible: event.target.value })}
                />
              </Field>
            </div>
            <Field label="Descripción">
              <Textarea
                rows={2}
                value={draft.description}
                onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              />
            </Field>
            <Field label="Observaciones">
              <Textarea
                rows={2}
                value={draft.observations ?? ""}
                onChange={(event) => setDraft({ ...draft, observations: event.target.value })}
              />
            </Field>
            <Button className="w-full" onClick={save}>
              <Wrench size={15} /> GUARDAR MANTENIMIENTO
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
