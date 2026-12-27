import type { Equipment, Incident } from "../../types";
import { toLocalDateKey } from "../../utils/date";
import type { FacilityActivityEvent } from "./activityStore";
import {
  FLOOR_ZONES,
  type FloorPlacement,
} from "./floorPlanData";
import {
  latestRecord,
  type OccupancyRecord,
} from "./occupancyData";

export type ShiftStatus = "active" | "upcoming" | "finished" | "none";

export interface ShiftInfo {
  status: ShiftStatus;
  label: string;
  range: string | null;
  detail: string;
}

export type DashboardPriorityLevel = "high" | "medium" | "low";
export type DashboardPriorityCategory =
  | "safety"
  | "incident"
  | "equipment"
  | "maintenance"
  | "occupancy";

export interface DashboardPriority {
  id: string;
  title: string;
  description: string;
  reason: string;
  level: DashboardPriorityLevel;
  category: DashboardPriorityCategory;
  action: { to: string; label: string };
}

export interface AttentionEquipmentItem {
  equipment: Equipment;
  zone: string;
  reason: string;
  status: Equipment["status"];
  incident?: Incident;
}

export type DashboardActivityType =
  | "incident"
  | "equipment"
  | "occupancy"
  | "distribution";

export interface DashboardActivity {
  id: string;
  type: DashboardActivityType;
  title: string;
  description: string;
  dateLabel: string;
  timeLabel: string | null;
  responsible?: string;
  to: string;
  timestamp: number;
}

export interface FitnessFloorDashboardData {
  shiftInfo: ShiftInfo;
  lastOccupancy: OccupancyRecord | null;
  lastOccupancyTotal: number | null;
  registeredZones: number;
  totalZones: number;
  missingZones: string[];
  equipmentCounts: {
    total: number;
    available: number;
    maintenance: number;
    outOfService: number;
    unavailable: number;
  };
  incidentCounts: {
    open: number;
    inProgress: number;
    pending: number;
    resolved: number;
  };
  priorities: DashboardPriority[];
  attentionEquipment: AttentionEquipmentItem[];
  activity: DashboardActivity[];
}

const MONTHS: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

const OCCUPANCY_STALE_MINUTES = 60;
const ACTIVITY_LIMIT = 8;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 12);
  }
  const match = /^(\d{1,2})\s+([A-Za-zÁÉÍÓÚáéíóúñÑ]+)\s+(\d{4})$/.exec(
    value.trim()
  );
  if (!match) return null;
  const month = MONTHS[match[2].slice(0, 3).toLowerCase()];
  if (month === undefined) return null;
  return new Date(Number(match[3]), month, Number(match[1]), 12);
}

function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86_400_000);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function isOpenIncident(incident: Incident): boolean {
  return incident.status !== "Resuelta";
}

function equipmentForIncident(
  incident: Incident,
  equipment: Equipment[]
): Equipment | undefined {
  return equipment.find(
    (item) => normalize(item.name) === normalize(incident.location)
  );
}

function getMaintenanceOverdue(
  equipment: Equipment,
  nowDate: Date
): { overdue: boolean; days: number | null } {
  const next = parseDate(equipment.nextMaintenance);
  if (!next) return { overdue: false, days: null };
  const daysUntil = daysBetween(nowDate, next);
  return { overdue: daysUntil < 0, days: Math.abs(daysUntil) };
}

export function getShiftInfo(
  shift: { from: string; to: string } | null,
  now: Date
): ShiftInfo {
  if (!shift) {
    return {
      status: "none",
      label: "Sin turno asignado",
      range: null,
      detail: "No hay turno asignado en tu horario para hoy.",
    };
  }

  const from = timeToMinutes(shift.from);
  const to = timeToMinutes(shift.to);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const status: ShiftStatus =
    from <= to
      ? nowMinutes < from
        ? "upcoming"
        : nowMinutes < to
          ? "active"
          : "finished"
      : nowMinutes >= from || nowMinutes < to
        ? "active"
        : "upcoming";
  const label =
    from >= 21 * 60 || from < 6 * 60
      ? "Turno de noche"
      : from < 12 * 60
        ? "Turno de mañana"
        : "Turno de tarde";
  const range = `${shift.from} – ${shift.to}`;
  const detail =
    status === "active"
      ? `Turno activo hasta las ${shift.to}.`
      : status === "upcoming"
        ? `Comienza a las ${shift.from}.`
        : `Finalizó a las ${shift.to}.`;

  return { status, label, range, detail };
}

function buildAttentionEquipment(
  equipment: Equipment[],
  incidents: Incident[],
  nowDate: Date,
  placements: FloorPlacement[] = []
): AttentionEquipmentItem[] {
  const items: { item: AttentionEquipmentItem; severity: number }[] = [];
  const hasPlacements = placements.length > 0;
  const placedById = new Map(
    placements
      .filter((placement) => placement.placed)
      .map((placement) => [placement.equipmentId, placement])
  );

  for (const item of equipment) {
    const placement = placedById.get(item.id);
    const zone = hasPlacements
      ? placement?.zone ?? item.location
      : item.location;
    const openIncidents = incidents
      .filter(
        (incident) =>
          isOpenIncident(incident) &&
          normalize(incident.location) === normalize(item.name)
      )
      .sort((a, b) => {
        const dateA = parseDate(a.date)?.getTime() ?? 0;
        const dateB = parseDate(b.date)?.getTime() ?? 0;
        return dateB - dateA;
      });
    const overdue = getMaintenanceOverdue(item, nowDate);
    const reasons: string[] = [];
    if (openIncidents[0]) {
      reasons.push(`${openIncidents[0].title} (${openIncidents[0].status})`);
    }
    if (item.status === "Fuera de servicio") reasons.push("Fuera de servicio");
    else if (item.status === "No disponible") reasons.push("No disponible");
    else if (item.status === "Mantenimiento") reasons.push("En mantenimiento");
    if (overdue.overdue && item.nextMaintenance) {
      reasons.push(`Revisión vencida desde ${item.nextMaintenance}`);
    }

    const needsAttention =
      item.status !== "Disponible" ||
      openIncidents.length > 0 ||
      overdue.overdue;
    if (!needsAttention) continue;

    const severity =
      openIncidents.some((incident) => incident.safety) ||
      item.status === "Fuera de servicio"
        ? 5
        : item.status === "No disponible"
          ? 4
          : openIncidents.length > 0
            ? 3
            : item.status === "Mantenimiento"
              ? 2
              : 1;

    items.push({
      item: {
        equipment: item,
        zone,
        reason: reasons.join(" · ") || "Requiere seguimiento",
        status: item.status,
        incident: openIncidents[0],
      },
      severity,
    });
  }

  return items
    .sort(
      (a, b) =>
        b.severity - a.severity ||
        a.item.equipment.name.localeCompare(b.item.equipment.name)
    )
    .map((entry) => entry.item);
}

function buildPriorities(
  equipment: Equipment[],
  incidents: Incident[],
  attentionEquipment: AttentionEquipmentItem[],
  lastOccupancy: OccupancyRecord | null,
  missingZones: string[],
  shiftInfo: ShiftInfo,
  now: Date
): DashboardPriority[] {
  const priorities: DashboardPriority[] = [];
  const handledIncidents = new Set<string>();
  const handledEquipment = new Set<string>();

  const add = (priority: DashboardPriority) => priorities.push(priority);

  for (const incident of incidents.filter(
    (item) => item.safety && isOpenIncident(item)
  )) {
    const item = equipmentForIncident(incident, equipment);
    add({
      id: `safety-${incident.id}`,
      title: `Revisar ${item?.name ?? incident.location}`,
      description: `Incidencia de seguridad: ${incident.title}.`,
      reason: `Abierta desde ${incident.date}.${
        item ? ` Estado actual: ${item.status}.` : ""
      } Debe permanecer fuera de servicio hasta su revisión.`,
      level: "high",
      category: "safety",
      action: { to: "/trainer/floor#incidencias", label: "Ver incidencia" },
    });
    handledIncidents.add(incident.id);
    if (item) handledEquipment.add(item.id);
  }

  for (const incident of incidents.filter(
    (item) => item.status === "Abierta" && !item.safety
  )) {
    if (handledIncidents.has(incident.id)) continue;
    const item = equipmentForIncident(incident, equipment);
    add({
      id: `incident-open-${incident.id}`,
      title: `Atender incidencia: ${incident.title}`,
      description: incident.description,
      reason: `Incidencia abierta desde ${incident.date}.${
        item ? ` Equipo: ${item.name} (${item.status}).` : ""
      }`,
      level:
        incident.severity === "Crítica" || incident.severity === "Alta"
          ? "high"
          : incident.severity === "Media"
            ? "medium"
            : "low",
      category: "incident",
      action: { to: "/trainer/floor#incidencias", label: "Ver incidencia" },
    });
    handledIncidents.add(incident.id);
    if (item) handledEquipment.add(item.id);
  }

  for (const incident of incidents.filter(
    (item) => item.status === "En proceso" && !item.safety
  )) {
    if (handledIncidents.has(incident.id)) continue;
    const item = equipmentForIncident(incident, equipment);
    add({
      id: `incident-progress-${incident.id}`,
      title: `Actualizar incidencia: ${incident.title}`,
      description: incident.description,
      reason: `En proceso desde ${incident.date}. Comprueba si existe una actualización.`,
      level:
        incident.severity === "Crítica" || incident.severity === "Alta"
          ? "high"
          : incident.severity === "Media"
            ? "medium"
            : "low",
      category: "incident",
      action: { to: "/trainer/floor#incidencias", label: "Ver incidencia" },
    });
    handledIncidents.add(incident.id);
    if (item) handledEquipment.add(item.id);
  }

  for (const item of attentionEquipment) {
    if (handledEquipment.has(item.equipment.id)) continue;
    const overdue = getMaintenanceOverdue(item.equipment, now);

    if (item.equipment.status === "Fuera de servicio") {
      add({
        id: `equipment-out-${item.equipment.id}`,
        title: `Revisar ${item.equipment.name}`,
        description: "Equipo fuera de servicio.",
        reason: "Requiere seguimiento hasta su puesta en marcha.",
        level: "high",
        category: "equipment",
        action: { to: "/trainer/floor#plano-sala", label: "Consultar equipamiento" },
      });
    } else if (item.equipment.status === "No disponible") {
      add({
        id: `equipment-unavailable-${item.equipment.id}`,
        title: `Revisar ${item.equipment.name}`,
        description: "Equipo no disponible.",
        reason: "No está operativo; comprueba su estado actual.",
        level: "medium",
        category: "equipment",
        action: { to: "/trainer/floor#plano-sala", label: "Consultar equipamiento" },
      });
    } else if (item.equipment.status === "Mantenimiento") {
      add({
        id: `equipment-maintenance-${item.equipment.id}`,
        title: `Seguimiento de ${item.equipment.name}`,
        description: "Equipo en mantenimiento.",
        reason: overdue.overdue
          ? `Revisión vencida desde ${item.equipment.nextMaintenance}. Comprueba la previsión de reparación.`
          : "Comprueba la previsión de reparación.",
        level: "medium",
        category: "maintenance",
        action: { to: "/trainer/floor#plano-sala", label: "Consultar equipamiento" },
      });
    } else if (overdue.overdue) {
      add({
        id: `equipment-overdue-${item.equipment.id}`,
        title: `Revisión vencida: ${item.equipment.name}`,
        description: `Próxima revisión ${item.equipment.nextMaintenance}.`,
        reason: `La revisión está vencida desde hace ${countLabel(
          overdue.days ?? 0,
          "día",
          "días"
        )}.`,
        level: "medium",
        category: "maintenance",
        action: { to: "/trainer/floor#plano-sala", label: "Consultar equipamiento" },
      });
    }
    handledEquipment.add(item.equipment.id);
  }

  if (lastOccupancy && missingZones.length > 0) {
    add({
      id: "occupancy-incomplete",
      title: "Completar control de ocupación",
      description: `Faltan ${countLabel(
        missingZones.length,
        "zona",
        "zonas"
      )}: ${missingZones.join(", ")}.`,
      reason: `El último control de las ${lastOccupancy.time} no incluye todas las zonas.`,
      level: "medium",
      category: "occupancy",
      action: {
        to: "/trainer/floor?newOccupancy=1#control-ocupacion",
        label: "Completar control",
      },
    });
  } else if (shiftInfo.status === "active") {
    const today = toLocalDateKey(now);
    const lastToday =
      lastOccupancy && lastOccupancy.date === today ? lastOccupancy : null;
    if (!lastToday) {
      add({
        id: "occupancy-missing-today",
        title: "Registrar control de ocupación",
        description: "No hay recuentos registrados hoy.",
        reason: "Durante tu turno activo no consta ningún control manual.",
        level: "medium",
        category: "occupancy",
        action: {
          to: "/trainer/floor?newOccupancy=1#control-ocupacion",
          label: "Registrar control",
        },
      });
    } else {
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const elapsed = nowMinutes - timeToMinutes(lastToday.time);
      if (elapsed >= OCCUPANCY_STALE_MINUTES) {
        add({
          id: "occupancy-stale",
          title: "Actualizar control de ocupación",
          description: `Último recuento a las ${lastToday.time}.`,
          reason: `Han pasado ${elapsed} minutos desde el último recuento manual.`,
          level: "low",
          category: "occupancy",
          action: {
            to: "/trainer/floor?newOccupancy=1#control-ocupacion",
            label: "Actualizar control",
          },
        });
      }
    }
  }

  const levelRank: Record<DashboardPriorityLevel, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  const categoryRank: Record<DashboardPriorityCategory, number> = {
    safety: 0,
    incident: 1,
    equipment: 2,
    maintenance: 3,
    occupancy: 4,
  };

  return [
    ...new Map(
      priorities
        .sort(
          (a, b) =>
            levelRank[a.level] - levelRank[b.level] ||
            categoryRank[a.category] - categoryRank[b.category]
        )
        .map((priority) => [priority.id, priority])
    ).values(),
  ];
}

function buildActivity(
  activityEvents: FacilityActivityEvent[],
  incidents: Incident[],
  occupancyRecords: OccupancyRecord[]
): DashboardActivity[] {
  const result: DashboardActivity[] = [];
  const seen = new Set<string>();

  for (const event of activityEvents) {
    const date = new Date(event.timestamp);
    const type: DashboardActivityType =
      event.type === "incident_created" || event.type === "incident_status"
        ? "incident"
        : event.type === "equipment_status"
          ? "equipment"
          : event.type === "occupancy"
            ? "occupancy"
            : "distribution";
    result.push({
      id: event.id,
      type,
      title: event.title,
      description: event.description,
      dateLabel: formatDate(date),
      timeLabel: formatTimeLabel(date),
      responsible: event.responsible,
      to: event.to,
      timestamp: date.getTime(),
    });
    seen.add(event.id);
  }

  const createdIncidentIds = new Set(
    activityEvents
      .filter((event) => event.type === "incident_created" && event.entityId)
      .map((event) => event.entityId as string)
  );
  for (const incident of incidents) {
    if (createdIncidentIds.has(incident.id)) continue;
    const date = parseDate(incident.date);
    if (date) date.setHours(0, 0, 0, 0);
    const id = `incident-${incident.id}`;
    if (seen.has(id)) continue;
    result.push({
      id,
      type: "incident",
      title: "Incidencia registrada",
      description: `${incident.title} · ${incident.status}`,
      dateLabel: incident.date,
      timeLabel: null,
      responsible: incident.responsible,
      to: "/trainer/floor#incidencias",
      timestamp: date?.getTime() ?? 0,
    });
    seen.add(id);
  }

  const occupancyEventIds = new Set(
    activityEvents
      .filter((event) => event.type === "occupancy" && event.entityId)
      .map((event) => event.entityId as string)
  );
  for (const record of occupancyRecords) {
    if (occupancyEventIds.has(record.id)) continue;
    const date = parseDate(record.date);
    if (date) {
      const [hours, minutes] = record.time.split(":").map(Number);
      date.setHours(hours || 0, minutes || 0, 0, 0);
    }
    const id = `occupancy-${record.id}`;
    if (seen.has(id)) continue;
    const registered = FLOOR_ZONES.filter(
      (zone) => typeof record.zones[zone.id] === "number"
    ).length;
    result.push({
      id,
      type: "occupancy",
      title: "Control de ocupación registrado",
      description: `${countLabel(
        Object.values(record.zones).reduce((total, value) => total + value, 0),
        "persona",
        "personas"
      )} · ${countLabel(registered, "zona", "zonas")}`,
      dateLabel: date ? formatDate(date) : record.date,
      timeLabel: record.time,
      responsible: record.instructorName,
      to: "/trainer/floor#control-ocupacion",
      timestamp: date?.getTime() ?? 0,
    });
    seen.add(id);
  }

  return result
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, ACTIVITY_LIMIT);
}

export function getFitnessFloorDashboard(params: {
  equipment: Equipment[];
  incidents: Incident[];
  occupancyRecords: OccupancyRecord[];
  activityEvents: FacilityActivityEvent[];
  placements?: FloorPlacement[];
  shift: { from: string; to: string } | null;
  now?: Date;
}): FitnessFloorDashboardData {
  const now = params.now ?? new Date();
  const nowDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    12
  );
  const shiftInfo = getShiftInfo(params.shift, now);
  const lastOccupancy = latestRecord(params.occupancyRecords);

  const registeredZoneIds = lastOccupancy
    ? FLOOR_ZONES.filter(
        (zone) => typeof lastOccupancy.zones[zone.id] === "number"
      )
    : [];
  const registeredZones = registeredZoneIds.length;
  const totalZones = FLOOR_ZONES.length;
  const missingZones = FLOOR_ZONES.filter(
    (zone) => !registeredZoneIds.some((item) => item.id === zone.id)
  ).map((zone) => zone.name);
  const lastOccupancyTotal =
    lastOccupancy && registeredZones > 0
      ? registeredZoneIds.reduce(
          (total, zone) => total + (lastOccupancy.zones[zone.id] ?? 0),
          0
        )
      : null;

  const equipmentCounts = {
    total: params.equipment.length,
    available: params.equipment.filter((item) => item.status === "Disponible")
      .length,
    maintenance: params.equipment.filter(
      (item) => item.status === "Mantenimiento"
    ).length,
    outOfService: params.equipment.filter(
      (item) => item.status === "Fuera de servicio"
    ).length,
    unavailable: params.equipment.filter(
      (item) => item.status === "No disponible"
    ).length,
  };

  const incidentCounts = {
    open: params.incidents.filter((incident) => incident.status === "Abierta")
      .length,
    inProgress: params.incidents.filter(
      (incident) => incident.status === "En proceso"
    ).length,
    pending: params.incidents.filter(
      (incident) => incident.status !== "Resuelta"
    ).length,
    resolved: params.incidents.filter(
      (incident) => incident.status === "Resuelta"
    ).length,
  };

  const attentionEquipment = buildAttentionEquipment(
    params.equipment,
    params.incidents,
    nowDate,
    params.placements ?? []
  );
  const priorities = buildPriorities(
    params.equipment,
    params.incidents,
    attentionEquipment,
    lastOccupancy,
    missingZones,
    shiftInfo,
    now
  );
  const activity = buildActivity(
    params.activityEvents,
    params.incidents,
    params.occupancyRecords
  );

  return {
    shiftInfo,
    lastOccupancy,
    lastOccupancyTotal,
    registeredZones,
    totalZones,
    missingZones,
    equipmentCounts,
    incidentCounts,
    priorities,
    attentionEquipment,
    activity,
  };
}
