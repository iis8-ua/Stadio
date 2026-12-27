import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  Grid3X3,
  Pencil,
  Plus,
  Save,
  Undo2,
  Wrench,
  X,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Confirmation } from "../../components/Confirmation";
import { Modal } from "../../components/Modal";
import { GymFloorPlan } from "../../components/facilities/GymFloorPlan";
import { EquipmentDetailPanel } from "../../components/facilities/EquipmentDetailPanel";
import { IncidentBoard, type IncidentFilter } from "../../components/facilities/IncidentBoard";
import { IncidentFormModal } from "../../components/facilities/IncidentFormModal";
import { IncidentDetailModal } from "../../components/facilities/IncidentDetailModal";
import { OccupancyControl } from "../../components/facilities/OccupancyControl";
import { OccupancyForm } from "../../components/facilities/OccupancyForm";
import { facilityRooms, findEmployeeById } from "../../data/employees";
import { FACILITY_DEFINITIONS } from "../../features/facilities/facilityConfig";
import type { EquipmentStatus, Incident } from "../../types";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { useRoles } from "../../features/settings/rolePermissions";
import { toLocalDateKey } from "../../utils/date";
import {
  FLOOR_ZONES,
  STATUS_COLORS,
  STATUS_LABELS,
  loadPlacements,
  savePlacements,
  zoneDefaultPosition,
  type FloorPlacement,
} from "../../features/facilities/floorPlanData";
import {
  totalPeople,
  type OccupancyRecord,
} from "../../features/facilities/occupancyData";
import {
  updateEquipment,
  updateIncidents,
  useEquipmentState,
  useIncidentState,
} from "../../features/facilities/facilitiesStore";
import {
  addMaintenanceRecord,
  getMaintenanceRecords,
} from "../../features/facilities/maintenanceStore";
import { appendAudit } from "../../features/settings/auditLog";
import {
  upsertOccupancyRecord,
  useOccupancyRecords,
} from "../../features/facilities/occupancyStore";
import { addFacilityActivity } from "../../features/facilities/activityStore";
import { useToast } from "../../hooks/useToast";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function todayLabel(): string {
  const date = new Date();
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function FitnessInstructorPage() {
  const { trainerEmployeeId, role } = useAuth();
  const { notify } = useToast();
  const roleConfigs = useRoles();
  const canManage =
    roleConfigs.find((config) => config.id === role)?.permissions.includes("sala.gestionar") ?? false;

  const trainer = findEmployeeById(trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID);
  const location = useLocation();

  const equipmentList = useEquipmentState();
  const incidentList = useIncidentState();
  const occupancyRecords = useOccupancyRecords();
  const [savedPlacements, setSavedPlacements] = useState<FloorPlacement[]>(() => loadPlacements());
  const [draftPlacements, setDraftPlacements] = useState<FloorPlacement[]>(savedPlacements);
  const [editing, setEditing] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [history, setHistory] = useState<FloorPlacement[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightStatus, setHighlightStatus] = useState<EquipmentStatus | null>(null);
  const [incidentFilter, setIncidentFilter] = useState<IncidentFilter>("Todas");
  const [incidentFormOpen, setIncidentFormOpen] = useState(false);
  const [incidentPresetLocation, setIncidentPresetLocation] = useState<string | undefined>();
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [incidentToDelete, setIncidentToDelete] = useState<Incident | null>(null);
  const [addEquipmentOpen, setAddEquipmentOpen] = useState(false);
  const [planMode, setPlanMode] = useState<"equipment" | "occupancy">("equipment");
  const [selectedOccupancyDate, setSelectedOccupancyDate] = useState(() =>
    toLocalDateKey(new Date())
  );
  const [selectedOccupancyTime, setSelectedOccupancyTime] = useState("");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [occupancyFormOpen, setOccupancyFormOpen] = useState(false);

  useEffect(() => {
    if (!location.hash) return;
    const target = location.hash.slice(1);
    const timer = window.setTimeout(() => {
      document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.hash]);

  useEffect(() => {
    if (!canManage) return;
    const params = new URLSearchParams(location.search);
    if (params.get("newOccupancy") !== "1") return;
    const timer = window.setTimeout(() => {
      setPlanMode("occupancy");
      setOccupancyFormOpen(true);
      document
        .getElementById("control-ocupacion")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.search, canManage]);

  const placements = editing ? draftPlacements : savedPlacements;
  const placedEquipment = equipmentList.filter((item) =>
    placements.some((placement) => placement.equipmentId === item.id && placement.placed)
  );

  const available = placedEquipment.filter((item) => item.status === "Disponible").length;
  const maintenance = placedEquipment.filter((item) => item.status === "Mantenimiento").length;
  const outOfService = placedEquipment.filter((item) => item.status === "Fuera de servicio").length;
  const openIncidents = incidentList.filter((incident) => incident.status === "Abierta").length;
  const inProgressIncidents = incidentList.filter(
    (incident) => incident.status === "En proceso"
  ).length;

  const selectedEquipment = equipmentList.find((item) => item.id === selectedId) ?? null;
  const selectedPlacement =
    placements.find((placement) => placement.equipmentId === selectedId && placement.placed) ?? null;
  const unplacedEquipment = equipmentList.filter(
    (item) => !draftPlacements.some((placement) => placement.equipmentId === item.id && placement.placed)
  );

  const occupancyForDate = occupancyRecords
    .filter((record) => record.date === selectedOccupancyDate)
    .sort((a, b) => a.time.localeCompare(b.time));
  const selectedOccupancyRecord =
    occupancyForDate.find((record) => record.time === selectedOccupancyTime) ??
    occupancyForDate[occupancyForDate.length - 1] ??
    null;
  const selectedZone = FLOOR_ZONES.find((zone) => zone.id === selectedZoneId) ?? null;

  const updateDraft = (next: FloorPlacement[]) => {
    setHistory((current) => [...current, draftPlacements.map((placement) => ({ ...placement }))]);
    setDraftPlacements(next);
  };

  const startEdit = () => {
    if (!canManage) return;
    setDraftPlacements(savedPlacements.map((placement) => ({ ...placement })));
    setHistory([]);
    setEditing(true);
    setPlanMode("equipment");
    setSelectedId(null);
    setSelectedZoneId(null);
    setHighlightStatus(null);
    setShowGrid(false);
  };

  const cancelEdit = () => {
    setDraftPlacements(savedPlacements.map((placement) => ({ ...placement })));
    setEditing(false);
    setHistory([]);
    setSelectedId(null);
    setShowGrid(false);
    notify("Cambios de distribución descartados", "info");
  };

  const saveEdit = () => {
    const next = draftPlacements.map((placement) => ({ ...placement }));
    const saved = savePlacements(next);
    if (!saved) {
      notify("No se pudo guardar la distribución localmente.", "error");
      return;
    }
    setSavedPlacements(next);
    setEditing(false);
    setHistory([]);
    setSelectedId(null);
    setShowGrid(false);
    addFacilityActivity({
      type: "distribution",
      title: "Distribución actualizada",
      description: "Se guardó una nueva distribución del plano de la sala.",
      responsible: trainer?.name ?? "Instructor",
      to: "/trainer/floor#plano-sala",
    });
    notify("Distribución guardada localmente (demo). Pendiente de backend.", "success");
  };

  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setDraftPlacements(previous);
    setHistory((current) => current.slice(0, -1));
  };

  const changeStatus = (id: string, status: EquipmentStatus) => {
    const item = equipmentList.find((equipmentItem) => equipmentItem.id === id);
    updateEquipment((current) =>
      current.map((equipmentItem) =>
        equipmentItem.id === id ? { ...equipmentItem, status } : equipmentItem
      )
    );
    let maintenanceRequested = false;
    if (status === "Mantenimiento" && item) {
      const hasOpenRecord = getMaintenanceRecords().some(
        (record) =>
          record.resourceType === "Equipamiento" &&
          record.resourceId === id &&
          record.status !== "Completado"
      );
      if (!hasOpenRecord) {
        addMaintenanceRecord({
          id: `maint-${Date.now()}`,
          resourceId: id,
          resourceName: item.name,
          resourceType: "Equipamiento",
          kind: "Correctivo",
          description: `Equipo marcado para mantenimiento desde Sala por ${trainer?.name ?? "Instructor"}.`,
          date: toLocalDateKey(new Date()),
          nextReview: item.nextMaintenance || undefined,
          responsible: "Mantenimiento",
          status: "Pendiente",
          observations: "Solicitud creada desde el portal de Sala.",
        });
        appendAudit(
          "Instalaciones",
          `Equipo ${item.name} enviado a mantenimiento desde Sala.`,
          item.name,
          trainer?.name ?? "Instructor"
        );
        maintenanceRequested = true;
      }
    }
    addFacilityActivity({
      type: "equipment_status",
      title:
        status === "Disponible"
          ? "Equipo disponible"
          : status === "Fuera de servicio"
            ? "Equipo fuera de servicio"
            : "Estado de equipo actualizado",
      description: `${item?.name ?? "Equipo"} · ${status}`,
      responsible: trainer?.name ?? "Instructor",
      entityId: id,
      to: "/trainer/floor#plano-sala",
    });
    notify(
      maintenanceRequested
        ? "Equipo enviado a mantenimiento. Solicitud creada."
        : "Estado actualizado localmente (demo). Pendiente de backend.",
      "success"
    );
  };

  const changeZone = (id: string, zone: string) => {
    const slot = draftPlacements.filter(
      (placement) => placement.placed && placement.zone === zone && placement.equipmentId !== id
    ).length;
    const position = zoneDefaultPosition(zone, slot);
    updateDraft(
      draftPlacements.map((placement) =>
        placement.equipmentId === id
          ? { ...placement, zone, x: position.x, y: position.y }
          : placement
      )
    );
  };

  const rotateMachine = (id: string) => {
    updateDraft(
      draftPlacements.map((placement) =>
        placement.equipmentId === id
          ? { ...placement, rotation: (placement.rotation + 90) % 360 }
          : placement
      )
    );
  };

  const removeFromPlan = (id: string) => {
    updateDraft(
      draftPlacements.map((placement) =>
        placement.equipmentId === id ? { ...placement, placed: false } : placement
      )
    );
    setSelectedId(null);
    notify("Equipo retirado del plano. Sigue existiendo en el sistema.", "info");
  };

  const addEquipment = (id: string) => {
    const item = equipmentList.find((equipmentItem) => equipmentItem.id === id);
    if (!item) return;
    const slot = draftPlacements.filter(
      (placement) => placement.placed && placement.zone === item.location
    ).length;
    const position = zoneDefaultPosition(item.location, slot);
    const existing = draftPlacements.find((placement) => placement.equipmentId === id);
    const next = existing
      ? draftPlacements.map((placement) =>
          placement.equipmentId === id
            ? {
                ...placement,
                placed: true,
                x: position.x,
                y: position.y,
                zone: item.location,
                rotation: 0,
              }
            : placement
        )
      : [
          ...draftPlacements,
          {
            equipmentId: id,
            x: position.x,
            y: position.y,
            rotation: 0,
            zone: item.location,
            placed: true,
          },
        ];
    updateDraft(next);
    setAddEquipmentOpen(false);
    setSelectedId(id);
    notify("Equipo añadido al plano (local).", "success");
  };

  const changeOccupancyDate = (date: string) => {
    setSelectedOccupancyDate(date);
    const next = occupancyRecords
      .filter((record) => record.date === date)
      .sort((a, b) => a.time.localeCompare(b.time));
    setSelectedOccupancyTime(next[next.length - 1]?.time ?? "");
    setSelectedZoneId(null);
  };

  const changeOccupancyTime = (time: string) => {
    setSelectedOccupancyTime(time);
    setSelectedZoneId(null);
  };

  const selectOccupancyRecord = (record: OccupancyRecord) => {
    setSelectedOccupancyDate(record.date);
    setSelectedOccupancyTime(record.time);
    setSelectedZoneId(null);
  };

  const registerOccupancy = (data: {
    date: string;
    time: string;
    zones: Record<string, number>;
  }) => {
    if (editing) {
      notify("Termina la edición de la distribución antes de registrar ocupación.", "info");
      return;
    }
    const existing = occupancyRecords.find(
      (record) => record.date === data.date && record.time === data.time
    );
    const record: OccupancyRecord = {
      id: existing?.id ?? `occupancy-${Date.now()}`,
      date: data.date,
      time: data.time,
      instructorId: trainer?.id ?? trainerEmployeeId ?? "",
      instructorName: trainer?.name ?? "Instructor",
      zones: data.zones,
    };
    upsertOccupancyRecord(record);
    addFacilityActivity({
      type: "occupancy",
      title: existing
        ? "Control de ocupación actualizado"
        : "Control de ocupación registrado",
      description: `${totalPeople(record)} personas · ${
        Object.keys(record.zones).length
      } zonas`,
      responsible: record.instructorName,
      entityId: record.id,
      to: "/trainer/floor#control-ocupacion",
    });
    setSelectedOccupancyDate(data.date);
    setSelectedOccupancyTime(data.time);
    setSelectedZoneId(null);
    setPlanMode("occupancy");
    setSelectedId(null);
    setHighlightStatus(null);
    notify(
      existing
        ? "Recuento actualizado localmente (temporal). Pendiente de backend."
        : "Recuento registrado localmente (temporal). Pendiente de backend.",
      "success"
    );
    window.setTimeout(() => {
      document.getElementById("plano-sala")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  };

  const changePlanMode = (mode: "equipment" | "occupancy") => {
    if (editing && mode === "occupancy") return;
    setPlanMode(mode);
    if (mode === "occupancy") {
      setSelectedId(null);
      setHighlightStatus(null);
    } else {
      setSelectedZoneId(null);
    }
  };

  const viewOccupancyOnPlan = () => {
    if (editing) {
      notify("Termina la edición de la distribución antes de ver la ocupación en el plano.", "info");
      return;
    }
    setPlanMode("occupancy");
    setSelectedId(null);
    setHighlightStatus(null);
    setSelectedZoneId(null);
    scrollToPlan();
  };

  const scrollToOccupancy = () => {
    document
      .getElementById("control-ocupacion")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openOccupancyForm = () => {
    if (editing) {
      notify("Termina la edición de la distribución antes de registrar ocupación.", "info");
      return;
    }
    setOccupancyFormOpen(true);
  };

  const openIncidentForm = (presetLocation?: string) => {
    setIncidentPresetLocation(presetLocation);
    setIncidentFormOpen(true);
  };

  const registerIncident = (data: Omit<Incident, "id" | "date" | "status">) => {
    const incident: Incident = {
      id: `local-${Date.now()}`,
      date: todayLabel(),
      status: "Abierta",
      ...data,
    };
    updateIncidents((current) => [incident, ...current]);
    addFacilityActivity({
      type: "incident_created",
      title: "Incidencia registrada",
      description: `${incident.title} · ${incident.location}`,
      responsible: trainer?.name ?? "Instructor",
      entityId: incident.id,
      to: "/trainer/floor#incidencias",
    });
    setIncidentFilter("Todas");
    notify("Incidencia registrada localmente (demo). Pendiente de backend.", "success");
  };

  const confirmDeleteIncident = () => {
    if (!incidentToDelete) return;
    updateIncidents((current) =>
      current.filter((item) => item.id !== incidentToDelete.id)
    );
    addFacilityActivity({
      type: "incident_status",
      title: "Incidencia eliminada",
      description: `${incidentToDelete.title} · ${incidentToDelete.location}`,
      responsible: trainer?.name ?? "Instructor",
      entityId: incidentToDelete.id,
      to: "/trainer/floor#incidencias",
    });
    if (selectedIncident?.id === incidentToDelete.id) setSelectedIncident(null);
    notify("Incidencia eliminada", "info");
    setIncidentToDelete(null);
  };

  const scrollToIncidents = (filter?: IncidentFilter) => {
    if (filter) setIncidentFilter(filter);
    window.setTimeout(() => {
      document.getElementById("incidencias")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 0);
  };

  const scrollToPlan = () => {
    document.getElementById("plano-sala")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleOutOfServiceHighlight = () => {
    setPlanMode("equipment");
    setSelectedZoneId(null);
    setHighlightStatus((current) =>
      current === "Fuera de servicio" ? null : "Fuera de servicio"
    );
    scrollToPlan();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Sala</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Ocupación, equipamiento e incidencias
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardBody className="p-4">
            <CheckCircle2 size={18} className="text-stadio-green" />
            <p className="mt-2 text-2xl font-extrabold text-stadio-black dark:text-white">{available}</p>
            <p className="text-xs text-stadio-gray">equipos disponibles</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
            <Wrench size={18} className="text-stadio-amber" />
            <p className="mt-2 text-2xl font-extrabold text-stadio-black dark:text-white">{maintenance}</p>
            <p className="text-xs text-stadio-gray">en mantenimiento</p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
            <AlertTriangle size={18} className="text-stadio-red" />
            <p className="mt-2 text-2xl font-extrabold text-stadio-black dark:text-white">{outOfService}</p>
            <p className="text-xs text-stadio-gray">fuera de servicio</p>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => openIncidentForm()}
          disabled={!canManage}
          className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm transition-colors hover:border-stadio-red/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-white/5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
            <Wrench size={16} />
          </span>
          <span>
            <span className="block text-sm font-bold text-stadio-black dark:text-white">
              Registrar incidencia
            </span>
            <span className="block text-xs text-stadio-gray">
              Informa de un problema en sala
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => scrollToIncidents("Abierta")}
          className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-white p-4 text-left shadow-sm transition-colors hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-amber/10 text-stadio-amber">
            <AlertTriangle size={16} />
          </span>
          <span>
            <span className="block text-sm font-bold text-stadio-black dark:text-white">
              Ver incidencias abiertas
            </span>
            <span className="block text-xs text-stadio-gray">
              {openIncidents} abiertas · {inProgressIncidents} en proceso
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={toggleOutOfServiceHighlight}
          className={`flex items-start gap-3 rounded-2xl border bg-white p-4 text-left shadow-sm transition-colors hover:border-stadio-red/40 dark:bg-white/5 ${
            highlightStatus === "Fuera de servicio"
              ? "border-stadio-red/50 bg-stadio-red/5 dark:border-red-900/60"
              : "border-gray-100 dark:border-white/10"
          }`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
            <Filter size={16} />
          </span>
          <span>
            <span className="block text-sm font-bold text-stadio-black dark:text-white">
              {highlightStatus === "Fuera de servicio"
                ? "Quitar destacado"
                : "Ver equipos fuera de servicio"}
            </span>
            <span className="block text-xs text-stadio-gray">
              {outOfService} equipos fuera de servicio
            </span>
          </span>
        </button>
      </div>

      <Card id="plano-sala" className="scroll-mt-24">
        <CardHeader
          title="PLANO DE LA SALA"
          subtitle={
            planMode === "equipment"
              ? "Distribución y estado del equipamiento"
              : "Ocupación por zonas del recuento seleccionado"
          }
          action={
            <Badge variant="neutral">
              {planMode === "equipment"
                ? `${placedEquipment.length} equipos`
                : selectedOccupancyRecord
                  ? `${selectedOccupancyRecord.time} · ${totalPeople(selectedOccupancyRecord)} pers.`
                  : "Sin datos"}
            </Badge>
          }
        />
        <CardBody className="space-y-3">
          {editing ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stadio-red/20 bg-stadio-red/5 p-2.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAddEquipmentOpen(true)}
              >
                <Plus size={14} /> AÑADIR EQUIPO
              </Button>
              <Button
                variant={showGrid ? "primary" : "secondary"}
                size="sm"
                onClick={() => setShowGrid((value) => !value)}
              >
                <Grid3X3 size={14} /> CUADRÍCULA
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={undo}
                disabled={history.length === 0}
              >
                <Undo2 size={14} /> DESHACER
              </Button>
              <Button size="sm" onClick={saveEdit}>
                <Save size={14} /> GUARDAR DISTRIBUCIÓN
              </Button>
              <Button variant="ghost" size="sm" onClick={cancelEdit}>
                <X size={14} /> CANCELAR
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-gray-200 p-0.5 dark:border-white/15">
                <button
                  type="button"
                  aria-pressed={planMode === "equipment"}
                  onClick={() => changePlanMode("equipment")}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                    planMode === "equipment"
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  Equipamiento
                </button>
                <button
                  type="button"
                  aria-pressed={planMode === "occupancy"}
                  onClick={() => changePlanMode("occupancy")}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors ${
                    planMode === "occupancy"
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  Ocupación
                </button>
              </div>

              {planMode === "equipment" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" onClick={startEdit} disabled={!canManage}>
                    <Pencil size={14} /> Editar
                  </Button>
                  <p className="text-xs text-stadio-gray dark:text-white/40">
                    {canManage
                      ? "Selecciona una máquina para ver su detalle."
                      : "Sin permiso para editar la sala. Vista de solo consulta."}
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs text-stadio-gray dark:text-white/40">
                    {selectedOccupancyRecord
                      ? `Recuento ${selectedOccupancyRecord.time} · ${totalPeople(selectedOccupancyRecord)} personas`
                      : "Sin recuento seleccionado"}
                  </p>
                  <Button variant="secondary" size="sm" onClick={scrollToOccupancy}>
                    Ver control
                  </Button>
                </div>
              )}
            </div>
          )}

          {highlightStatus && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-stadio-red/20 bg-stadio-red/5 px-3 py-2 text-xs text-stadio-gray-dark dark:text-white/70">
              <Filter size={14} className="text-stadio-red" />
              Destacando: <span className="font-bold">{STATUS_LABELS[highlightStatus]}</span>
              <button
                type="button"
                onClick={() => setHighlightStatus(null)}
                className="ml-auto inline-flex items-center gap-1 font-bold text-stadio-red hover:underline"
              >
                <X size={12} /> QUITAR FILTRO
              </button>
            </div>
          )}

          <div
            className={`grid gap-4 ${
              (planMode === "equipment" && selectedEquipment && selectedPlacement) ||
              (planMode === "occupancy" && selectedZone)
                ? "lg:grid-cols-[minmax(0,1fr)_340px]"
                : ""
            }`}
          >
            <div className="h-[360px] sm:h-[520px] lg:h-[600px]">
              <GymFloorPlan
                equipment={equipmentList}
                placements={placements}
                selectedId={selectedId}
                onSelect={setSelectedId}
                editing={editing}
                showGrid={showGrid}
                highlightStatus={highlightStatus}
                onPlacementsChange={updateDraft}
                mode={planMode}
                occupancy={selectedOccupancyRecord}
                selectedZoneId={selectedZoneId}
                onSelectZone={setSelectedZoneId}
              />
            </div>

            {planMode === "equipment" && selectedEquipment && selectedPlacement && (
              <EquipmentDetailPanel
                equipment={selectedEquipment}
                placement={selectedPlacement}
                incidents={incidentList}
                editing={editing}
                canManage={canManage}
                onClose={() => setSelectedId(null)}
                onStatusChange={(status) => changeStatus(selectedEquipment.id, status)}
                onRegisterIncident={() => openIncidentForm(selectedEquipment.name)}
                onZoneChange={(zone) => changeZone(selectedEquipment.id, zone)}
                onRotate={() => rotateMachine(selectedEquipment.id)}
                onRemoveFromPlan={() => removeFromPlan(selectedEquipment.id)}
                onViewIncidents={() => scrollToIncidents()}
              />
            )}

            {planMode === "occupancy" && selectedZone && (
              <div className="h-fit rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-stadio-gray-dark/40">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                      Zona seleccionada
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold text-stadio-black dark:text-white">
                      {selectedZone.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedZoneId(null)}
                    className="rounded-md p-1 text-stadio-gray transition-colors hover:bg-stadio-gray-light hover:text-stadio-black dark:hover:bg-white/10 dark:hover:text-white"
                    aria-label="Cerrar detalle de zona"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="mt-4 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                  {selectedOccupancyRecord &&
                  typeof selectedOccupancyRecord.zones[selectedZone.id] === "number" ? (
                    <>
                      <p className="text-3xl font-extrabold text-stadio-black dark:text-white">
                        {selectedOccupancyRecord.zones[selectedZone.id]}
                      </p>
                      <p className="text-xs text-stadio-gray">personas en el recuento</p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-extrabold text-stadio-gray dark:text-white/60">
                        Sin datos
                      </p>
                      <p className="text-xs text-stadio-gray">
                        No hay recuento para la hora seleccionada.
                      </p>
                    </>
                  )}
                </div>

                {selectedOccupancyRecord && (
                  <p className="mt-3 text-[11px] text-stadio-gray dark:text-white/40">
                    Recuento de las {selectedOccupancyRecord.time} ·{" "}
                    {totalPeople(selectedOccupancyRecord)} personas en total.
                  </p>
                )}
                <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/40">
                  Selecciona otra zona en el plano o en la tabla del control de ocupación.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
            {planMode === "equipment" ? (
              (Object.keys(STATUS_COLORS) as EquipmentStatus[]).map((status) => (
                <span
                  key={status}
                  className="inline-flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/60"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[status] }}
                  />
                  {STATUS_LABELS[status]}
                </span>
              ))
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/60">
                  <span className="h-2.5 w-2.5 rounded-full bg-stadio-red/20" /> Menos personas
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/60">
                  <span className="h-2.5 w-2.5 rounded-full bg-stadio-red" /> Más personas
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/60">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-200" /> Sin datos
                </span>
              </>
            )}
          </div>
        </CardBody>
      </Card>

      <OccupancyControl
        records={occupancyRecords}
        zones={FLOOR_ZONES}
        selectedDate={selectedOccupancyDate}
        selectedRecord={selectedOccupancyRecord}
        selectedZoneId={selectedZoneId}
        canManage={canManage}
        registerDisabled={editing}
        viewOnPlanDisabled={editing}
        onDateChange={changeOccupancyDate}
        onTimeChange={changeOccupancyTime}
        onSelectRecord={selectOccupancyRecord}
        onSelectZone={setSelectedZoneId}
        onRegister={openOccupancyForm}
        onViewOnPlan={viewOccupancyOnPlan}
      />

      <IncidentBoard
        incidents={incidentList}
        filter={incidentFilter}
        onFilterChange={setIncidentFilter}
        canManage={canManage}
        canDelete={canManage}
        onRegister={() => openIncidentForm()}
        onSelect={setSelectedIncident}
        onDelete={setIncidentToDelete}
      />

      <Modal
        open={addEquipmentOpen}
        onClose={() => setAddEquipmentOpen(false)}
        title="Añadir equipamiento al plano"
      >
        {unplacedEquipment.length === 0 ? (
          <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
            Todo el equipamiento está en el plano.
          </p>
        ) : (
          <div className="space-y-2">
            {unplacedEquipment.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => addEquipment(item.id)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/40 dark:border-white/10"
              >
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{item.name}</p>
                  <p className="text-xs text-stadio-gray">
                    {item.type} · {item.location}
                  </p>
                </div>
                <Plus size={16} className="shrink-0 text-stadio-red" />
              </button>
            ))}
          </div>
        )}
      </Modal>

      <OccupancyForm
        key={occupancyFormOpen ? "ocupacion-abierta" : "ocupacion-cerrada"}
        open={occupancyFormOpen}
        onClose={() => setOccupancyFormOpen(false)}
        zones={FLOOR_ZONES}
        instructorName={trainer?.name ?? "Instructor"}
        onSubmit={registerOccupancy}
      />

      <IncidentFormModal
        key={incidentFormOpen ? incidentPresetLocation ?? "nueva-incidencia" : "cerrada"}
        open={incidentFormOpen}
        onClose={() => setIncidentFormOpen(false)}
        equipment={equipmentList}
        roomNames={[
          ...facilityRooms.map((room) => room.name),
          ...new Set(
            Object.values(FACILITY_DEFINITIONS).flatMap((definition) => [
              definition.name,
              ...definition.resources.map((resource) => resource.name),
            ])
          ),
        ]}
        presetLocation={incidentPresetLocation}
        onSubmit={registerIncident}
      />

      <IncidentDetailModal
        key={selectedIncident?.id ?? "sin-incidencia"}
        incident={selectedIncident}
        canManage={false}
        onClose={() => setSelectedIncident(null)}
        onStatusChange={() => {}}
      />

      <Confirmation
        open={incidentToDelete !== null}
        title="Eliminar incidencia"
        message={`¿Quieres eliminar la incidencia «${incidentToDelete?.title ?? ""}»? Esta acción no se puede deshacer.`}
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        onConfirm={confirmDeleteIncident}
        onCancel={() => setIncidentToDelete(null)}
        danger
      />
    </div>
  );
}
