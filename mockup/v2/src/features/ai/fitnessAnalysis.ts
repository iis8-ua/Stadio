import type { Equipment, Incident } from "../../types";
import { facilityRooms } from "../../data/employees";
import {
  FLOOR_ZONES,
  type FloorPlacement,
} from "../facilities/floorPlanData";
import { totalPeople, type OccupancyRecord } from "../facilities/occupancyData";

/**
 * Criterios iniciales de análisis. Son reglas deterministas y configurables:
 * no sustituyen una validación técnica ni un modelo externo.
 */
const TREND_CHANGE_PCT = 10;
const RECENT_INCIDENT_DAYS = 60;
const UPCOMING_MAINTENANCE_DAYS = 30;
const PREDICTION_MIN_RECORDS = 6;
const PREDICTION_MIN_DATES = 3;
const PREDICTION_MIN_WEEKDAYS = 2;

export type FitnessRecommendationCategory =
  | "equipment"
  | "occupancy"
  | "utilization"
  | "safety"
  | "maintenance";

export type FitnessPriority = "high" | "medium" | "low";

export interface FitnessRecommendation {
  id: string;
  title: string;
  category: FitnessRecommendationCategory;
  problem: string;
  recommendation: string;
  priority: FitnessPriority;
  evidence: string[];
  period?: string;
  action?: { to: string; label: string };
  /** Peso interno para ordenar por impacto potencial. */
  impact: number;
}

export interface FitnessIndicators {
  totalEquipment: number;
  available: number;
  maintenance: number;
  outOfService: number;
  unavailable: number;
  openIncidents: number;
  inProgressIncidents: number;
  totalPendingIncidents: number;
  resolvedIncidents: number;
  safetyIncidents: number;
}

export interface EquipmentIssue {
  equipment: Equipment;
  incidentCount: number;
  safetyIncidentCount: number;
  openIncidentCount: number;
  lastIncidentDate: string | null;
  lastIncidentTitle: string | null;
  daysSinceLastOpenIncident: number | null;
  lastMaintenanceDate: string | null;
  daysSinceLastMaintenance: number | null;
  nextMaintenanceDate: string | null;
  daysUntilMaintenance: number | null;
  maintenanceStatus: "overdue" | "upcoming" | "scheduled" | "unknown";
  recurrence: "none" | "isolated" | "recurrent";
  ageKnown: boolean;
}

export interface CategoryIssue {
  type: string;
  equipmentCount: number;
  incidentCount: number;
  safetyIncidentCount: number;
  overdueMaintenanceCount: number;
  maintenanceCount: number;
  unavailableCount: number;
  outOfServiceCount: number;
  affectedEquipment: string[];
}

export interface OccupancyZoneSummary {
  zoneId: string;
  zoneName: string;
  capacity: number | null;
  recordCount: number;
  average: number | null;
  max: number | null;
  maxDate: string | null;
  maxTime: string | null;
  averagePct: number | null;
  maxPct: number | null;
  recordsAtOrAboveCapacity: number;
}

export interface OccupancyHourSummary {
  hour: string;
  averageTotal: number;
  maxTotal: number;
  recordCount: number;
}

export interface OccupancyDaySummary {
  weekday: string;
  averageTotal: number;
  maxTotal: number;
  recordCount: number;
}

export interface OccupancyTrend {
  zoneId: string;
  zoneName: string;
  direction: "up" | "down" | "stable" | "insufficient";
  currentAverage: number | null;
  previousAverage: number | null;
  changePct: number | null;
  currentPeriod: string | null;
  previousPeriod: string | null;
  evidence: string;
}

export interface OccupancyAnalysis {
  hasData: boolean;
  recordCount: number;
  dateCount: number;
  period: string | null;
  totalAverage: number | null;
  totalMax: number | null;
  peakHours: OccupancyHourSummary[];
  peakDays: OccupancyDaySummary[];
  zones: OccupancyZoneSummary[];
  hourly: OccupancyHourSummary[];
  weekdays: OccupancyDaySummary[];
  trends: OccupancyTrend[];
  capacityZoneCount: number;
  notes: string[];
}

export interface OccupancyPrediction {
  hasEnoughData: boolean;
  sampleSize: number;
  dateCount: number;
  weekdayCount: number;
  peakHours: OccupancyHourSummary[];
  peakDays: OccupancyDaySummary[];
  note: string;
}

export interface IncidentTrend {
  direction: "up" | "down" | "stable" | "insufficient";
  currentCount: number;
  previousCount: number;
  currentPeriod: string;
  previousPeriod: string;
  changePct: number | null;
  note: string;
}

export interface ReorganizationProposal {
  id: string;
  zone: string;
  problem: string;
  evidence: string[];
  change: string;
  benefit: string;
  limitations: string;
  action: { to: string; label: string };
}

export interface EquipmentByZone {
  zoneId: string;
  zoneName: string;
  equipmentCount: number;
  equipmentNames: string[];
}

export interface FitnessAnalysis {
  indicators: FitnessIndicators;
  priority: FitnessRecommendation | null;
  recommendations: FitnessRecommendation[];
  otherRecommendations: FitnessRecommendation[];
  equipmentIssues: EquipmentIssue[];
  categoryIssues: CategoryIssue[];
  maintenance: {
    overdue: EquipmentIssue[];
    upcoming: EquipmentIssue[];
    unknown: EquipmentIssue[];
  };
  safety: {
    incidents: Incident[];
    equipment: EquipmentIssue[];
  };
  occupancy: OccupancyAnalysis;
  incidentTrend: IncidentTrend;
  prediction: OccupancyPrediction;
  proposals: ReorganizationProposal[];
  equipmentByZone: EquipmentByZone[];
  assessments: {
    replacement: string;
    resolution: string;
    individualUsage: string;
  };
  dataCoverage: {
    available: string[];
    missing: string[];
  };
  analyzedAt: string;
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

const WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

const WEEKDAY_ORDER = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]), 12);
  }
  const match = /^(\d{1,2})\s+([A-Za-zÁÉÍÓÚáéíóúñÑ]+)\s+(\d{4})$/.exec(value.trim());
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

function formatWeekRange(weekStartIso: string): string {
  const start = parseDate(weekStartIso);
  if (!start) return weekStartIso;
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

function weekdayName(iso: string): string {
  const date = parseDate(iso);
  return date ? WEEKDAYS[date.getDay()] : "Sin fecha";
}

function weekStart(iso: string): string | null {
  const date = parseDate(iso);
  if (!date) return null;
  const offset = (date.getDay() + 6) % 7;
  const monday = new Date(date);
  monday.setDate(monday.getDate() - offset);
  return toIso(monday);
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((total, value) => total + value, 0) / values.length) * 10) / 10;
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function equipmentForIncident(
  incident: Incident,
  equipment: Equipment[]
): Equipment | undefined {
  return equipment.find((item) => normalize(item.name) === normalize(incident.location));
}

function incidentPeriod(incidents: Incident[]): string | undefined {
  const dates = incidents
    .map((incident) => parseDate(incident.date))
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  if (dates.length === 0) return undefined;
  const first = dates[0];
  const last = dates[dates.length - 1];
  return first.getTime() === last.getTime()
    ? formatDate(first)
    : `${formatDate(first)} – ${formatDate(last)}`;
}

function buildEquipmentIssues(
  equipment: Equipment[],
  incidents: Incident[],
  now: Date
): EquipmentIssue[] {
  return equipment.map((item) => {
    const itemIncidents = incidents.filter(
      (incident) => normalize(incident.location) === normalize(item.name)
    );
    const sortedIncidents = [...itemIncidents].sort((a, b) => {
      const dateA = parseDate(a.date)?.getTime() ?? 0;
      const dateB = parseDate(b.date)?.getTime() ?? 0;
      return dateA - dateB;
    });
    const lastIncident = sortedIncidents[sortedIncidents.length - 1] ?? null;
    const openIncidents = sortedIncidents.filter(
      (incident) => incident.status !== "Resuelta"
    );
    const lastOpenIncident = openIncidents[openIncidents.length - 1] ?? null;
    const lastOpenDate = parseDate(lastOpenIncident?.date);
    const lastMaintenanceDate = parseDate(item.lastMaintenance);
    const nextMaintenanceDate = parseDate(item.nextMaintenance);
    const daysUntilMaintenance = nextMaintenanceDate
      ? daysBetween(now, nextMaintenanceDate)
      : null;
    const maintenanceStatus: EquipmentIssue["maintenanceStatus"] =
      nextMaintenanceDate === null
        ? "unknown"
        : (daysUntilMaintenance ?? 0) < 0
          ? "overdue"
          : (daysUntilMaintenance ?? 0) <= UPCOMING_MAINTENANCE_DAYS
            ? "upcoming"
            : "scheduled";

    return {
      equipment: item,
      incidentCount: itemIncidents.length,
      safetyIncidentCount: itemIncidents.filter((incident) => incident.safety).length,
      openIncidentCount: openIncidents.length,
      lastIncidentDate: lastIncident?.date ?? null,
      lastIncidentTitle: lastIncident?.title ?? null,
      daysSinceLastOpenIncident: lastOpenDate ? daysBetween(lastOpenDate, now) : null,
      lastMaintenanceDate: lastMaintenanceDate ? formatDate(lastMaintenanceDate) : null,
      daysSinceLastMaintenance: lastMaintenanceDate
        ? daysBetween(lastMaintenanceDate, now)
        : null,
      nextMaintenanceDate: nextMaintenanceDate ? formatDate(nextMaintenanceDate) : null,
      daysUntilMaintenance,
      maintenanceStatus,
      recurrence:
        itemIncidents.length >= 2
          ? "recurrent"
          : itemIncidents.length === 1
            ? "isolated"
            : "none",
      // El modelo actual no guarda fecha de alta ni antigüedad del equipo.
      ageKnown: false,
    };
  });
}

function buildCategoryIssues(
  equipment: Equipment[],
  equipmentIssues: EquipmentIssue[]
): CategoryIssue[] {
  const map = new Map<string, CategoryIssue>();

  for (const item of equipment) {
    const issue = equipmentIssues.find(
      (entry) => entry.equipment.id === item.id
    );
    if (!issue) continue;
    const entry =
      map.get(item.type) ?? {
        type: item.type,
        equipmentCount: 0,
        incidentCount: 0,
        safetyIncidentCount: 0,
        overdueMaintenanceCount: 0,
        maintenanceCount: 0,
        unavailableCount: 0,
        outOfServiceCount: 0,
        affectedEquipment: [],
      };

    entry.equipmentCount += 1;
    entry.incidentCount += issue.incidentCount;
    entry.safetyIncidentCount += issue.safetyIncidentCount;
    entry.overdueMaintenanceCount +=
      issue.maintenanceStatus === "overdue" ? 1 : 0;
    entry.maintenanceCount += item.status === "Mantenimiento" ? 1 : 0;
    entry.unavailableCount += item.status === "No disponible" ? 1 : 0;
    entry.outOfServiceCount += item.status === "Fuera de servicio" ? 1 : 0;

    const hasIssue =
      issue.incidentCount > 0 ||
      issue.maintenanceStatus === "overdue" ||
      item.status !== "Disponible";
    if (hasIssue && !entry.affectedEquipment.includes(item.name)) {
      entry.affectedEquipment.push(item.name);
    }

    map.set(item.type, entry);
  }

  return [...map.values()].sort((a, b) => {
    const scoreA =
      a.safetyIncidentCount * 3 +
      a.incidentCount * 2 +
      a.overdueMaintenanceCount;
    const scoreB =
      b.safetyIncidentCount * 3 +
      b.incidentCount * 2 +
      b.overdueMaintenanceCount;
    return scoreB - scoreA || a.type.localeCompare(b.type);
  });
}

function buildOccupancyAnalysis(
  records: OccupancyRecord[]
): OccupancyAnalysis {
  const sortedRecords = [...records].sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  );
  const hasData = sortedRecords.length > 0;
  const dateCount = new Set(sortedRecords.map((record) => record.date)).size;
  const dates = sortedRecords
    .map((record) => parseDate(record.date))
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime());
  const period =
    dates.length === 0
      ? null
      : dates[0].getTime() === dates[dates.length - 1].getTime()
        ? formatDate(dates[0])
        : `${formatDate(dates[0])} – ${formatDate(dates[dates.length - 1])}`;

  const capacityByName = new Map(
    facilityRooms.map((room) => [normalize(room.name), room.capacity])
  );

  const zones: OccupancyZoneSummary[] = FLOOR_ZONES.map((zone) => {
    const values = sortedRecords
      .map((record) => ({ record, value: record.zones[zone.id] }))
      .filter(
        (entry): entry is { record: OccupancyRecord; value: number } =>
          typeof entry.value === "number"
      );
    const numbers = values.map((entry) => entry.value);
    const zoneAverage = average(numbers);
    const zoneMax = numbers.length > 0 ? Math.max(...numbers) : null;
    const maxEntry =
      zoneMax === null ? undefined : values.find((entry) => entry.value === zoneMax);
    const capacity = capacityByName.get(normalize(zone.name)) ?? null;
    const recordsAtOrAboveCapacity =
      capacity === null
        ? 0
        : values.filter((entry) => entry.value >= capacity).length;

    return {
      zoneId: zone.id,
      zoneName: zone.name,
      capacity,
      recordCount: values.length,
      average: zoneAverage,
      max: zoneMax,
      maxDate: maxEntry?.record.date ?? null,
      maxTime: maxEntry?.record.time ?? null,
      averagePct:
        capacity !== null && zoneAverage !== null
          ? Math.round((zoneAverage / capacity) * 100)
          : null,
      maxPct:
        capacity !== null && zoneMax !== null
          ? Math.round((zoneMax / capacity) * 100)
          : null,
      recordsAtOrAboveCapacity,
    };
  });

  const totals = sortedRecords.map((record) => totalPeople(record));
  const totalAverage = average(totals);
  const totalMax = totals.length > 0 ? Math.max(...totals) : null;

  const hourMap = new Map<string, number[]>();
  for (const record of sortedRecords) {
    const hour = `${record.time.slice(0, 2)}:00`;
    const values = hourMap.get(hour) ?? [];
    values.push(totalPeople(record));
    hourMap.set(hour, values);
  }
  const hourly: OccupancyHourSummary[] = [...hourMap.entries()]
    .map(([hour, values]) => ({
      hour,
      averageTotal: average(values) ?? 0,
      maxTotal: Math.max(...values),
      recordCount: values.length,
    }))
    .sort((a, b) => a.hour.localeCompare(b.hour));
  const maxHourAverage =
    hourly.length > 0 ? Math.max(...hourly.map((entry) => entry.averageTotal)) : 0;
  const peakHours =
    hourly.length === 0
      ? []
      : hourly.filter((entry) => entry.averageTotal === maxHourAverage);

  const weekdayMap = new Map<string, number[]>();
  for (const record of sortedRecords) {
    const day = weekdayName(record.date);
    const values = weekdayMap.get(day) ?? [];
    values.push(totalPeople(record));
    weekdayMap.set(day, values);
  }
  const weekdays: OccupancyDaySummary[] = WEEKDAY_ORDER.flatMap((weekday) => {
    const values = weekdayMap.get(weekday);
    if (!values) return [];
    return [
      {
        weekday,
        averageTotal: average(values) ?? 0,
        maxTotal: Math.max(...values),
        recordCount: values.length,
      },
    ];
  });
  const maxWeekdayAverage =
    weekdays.length > 0
      ? Math.max(...weekdays.map((entry) => entry.averageTotal))
      : 0;
  const peakDays =
    weekdays.length === 0
      ? []
      : weekdays.filter((entry) => entry.averageTotal === maxWeekdayAverage);

  const weekMap = new Map<string, OccupancyRecord[]>();
  for (const record of sortedRecords) {
    const key = weekStart(record.date);
    if (!key) continue;
    const values = weekMap.get(key) ?? [];
    values.push(record);
    weekMap.set(key, values);
  }
  const weekKeys = [...weekMap.keys()].sort();
  const notes: string[] = [];

  if (hasData) {
    notes.push(
      "Las comparaciones entre zonas sin aforo máximo configurado son relativas; no se etiqueta saturación por tener más personas que otra zona."
    );
    notes.push(
      "Los recuentos pertenecen a la sesión actual y no se persisten al recargar."
    );
  } else {
    notes.push(
      "No hay recuentos de ocupación registrados en esta sesión. Regístralos en Sala → Control de ocupación para activar el análisis."
    );
  }

  const capacityZones = zones.filter((zone) => zone.capacity !== null);
  if (capacityZones.length > 0) {
    notes.push(
      `Capacidad configurada solo para ${capacityZones
        .map((zone) => `${zone.zoneName} (${zone.capacity})`)
        .join(", ")}.`
    );
  } else if (hasData) {
    notes.push("No hay aforo máximo configurado para ninguna zona del plano.");
  }

  let trends: OccupancyTrend[] = [];
  if (weekKeys.length >= 2) {
    const latestKey = weekKeys[weekKeys.length - 1];
    const previousKey = weekKeys[weekKeys.length - 2];
    const latestRecords = weekMap.get(latestKey) ?? [];
    const previousRecords = weekMap.get(previousKey) ?? [];

    if (latestRecords.length < 2 || previousRecords.length < 2) {
      notes.push(
        "Se necesitan al menos 2 recuentos en cada una de las dos últimas semanas para comparar tendencias."
      );
    } else {
      trends = FLOOR_ZONES.flatMap((zone) => {
        const currentValues = latestRecords
          .map((record) => record.zones[zone.id])
          .filter((value): value is number => typeof value === "number");
        const previousValues = previousRecords
          .map((record) => record.zones[zone.id])
          .filter((value): value is number => typeof value === "number");
        const currentAverage = average(currentValues);
        const previousAverage = average(previousValues);
        if (currentAverage === null || previousAverage === null) return [];

        const changePct =
          previousAverage > 0
            ? Math.round(((currentAverage - previousAverage) / previousAverage) * 100)
            : null;
        const direction: OccupancyTrend["direction"] =
          changePct === null
            ? currentAverage > 0
              ? "up"
              : "stable"
            : changePct >= TREND_CHANGE_PCT
              ? "up"
              : changePct <= -TREND_CHANGE_PCT
                ? "down"
                : "stable";

        return [
          {
            zoneId: zone.id,
            zoneName: zone.name,
            direction,
            currentAverage,
            previousAverage,
            changePct,
            currentPeriod: formatWeekRange(latestKey),
            previousPeriod: formatWeekRange(previousKey),
            evidence: `${zone.name}: media ${currentAverage} personas en la semana actual (${countLabel(
              currentValues.length,
              "recuento",
              "recuentos"
            )}) frente a ${previousAverage} en la anterior (${countLabel(
              previousValues.length,
              "recuento",
              "recuentos"
            )})${
              changePct === null ? " (sin base previa)" : ` (${changePct > 0 ? "+" : ""}${changePct}%)`
            }.`,
          },
        ];
      });
    }
  } else if (hasData) {
    notes.push(
      "Todavía no hay dos semanas con recuentos suficientes para comparar tendencias."
    );
  }

  return {
    hasData,
    recordCount: sortedRecords.length,
    dateCount,
    period,
    totalAverage,
    totalMax,
    peakHours,
    peakDays,
    zones,
    hourly,
    weekdays,
    trends,
    capacityZoneCount: capacityZones.length,
    notes,
  };
}

function buildIncidentTrend(incidents: Incident[], now: Date): IncidentTrend {
  const currentStart = new Date(now);
  currentStart.setDate(currentStart.getDate() - RECENT_INCIDENT_DAYS);
  const previousStart = new Date(now);
  previousStart.setDate(previousStart.getDate() - RECENT_INCIDENT_DAYS * 2);

  let currentCount = 0;
  let previousCount = 0;
  for (const incident of incidents) {
    const date = parseDate(incident.date);
    if (!date) continue;
    if (date >= currentStart && date <= now) currentCount += 1;
    else if (date >= previousStart && date < currentStart) previousCount += 1;
  }

  const changePct =
    previousCount > 0
      ? Math.round(((currentCount - previousCount) / previousCount) * 100)
      : null;
  const direction: IncidentTrend["direction"] =
    currentCount === 0 && previousCount === 0
      ? "insufficient"
      : currentCount > previousCount
        ? "up"
        : currentCount < previousCount
          ? "down"
          : "stable";
  const smallSample = currentCount + previousCount < 5;

  return {
    direction,
    currentCount,
    previousCount,
    currentPeriod: `${formatDate(currentStart)} – ${formatDate(now)}`,
    previousPeriod: `${formatDate(previousStart)} – ${formatDate(
      new Date(currentStart.getTime() - 86_400_000)
    )}`,
    changePct,
    note:
      currentCount === 0 && previousCount === 0
        ? "No hay incidencias registradas en ninguno de los dos periodos comparados."
        : smallSample
          ? "La muestra es pequeña; la tendencia debe confirmarse con más historial."
          : "Comparación de dos periodos equivalentes de 60 días.",
  };
}

function buildPrediction(
  occupancy: OccupancyAnalysis
): OccupancyPrediction {
  const weekdayCount = occupancy.weekdays.length;
  const hasEnoughData =
    occupancy.recordCount >= PREDICTION_MIN_RECORDS &&
    occupancy.dateCount >= PREDICTION_MIN_DATES &&
    weekdayCount >= PREDICTION_MIN_WEEKDAYS;

  return {
    hasEnoughData,
    sampleSize: occupancy.recordCount,
    dateCount: occupancy.dateCount,
    weekdayCount,
    peakHours: occupancy.peakHours,
    peakDays: occupancy.peakDays,
    note: hasEnoughData
      ? `Estimación basada en ${countLabel(
          occupancy.recordCount,
          "recuento",
          "recuentos"
        )} de ${countLabel(occupancy.dateCount, "fecha", "fechas")}. No es un dato observado.`
      : `Se necesitan al menos ${PREDICTION_MIN_RECORDS} recuentos en ${PREDICTION_MIN_DATES} fechas y ${PREDICTION_MIN_WEEKDAYS} días de la semana. Datos actuales: ${countLabel(
          occupancy.recordCount,
          "recuento",
          "recuentos"
        )} en ${countLabel(occupancy.dateCount, "fecha", "fechas")} y ${countLabel(
          weekdayCount,
          "día",
          "días"
        )}.`,
  };
}

function buildEquipmentByZone(
  equipment: Equipment[],
  placements: FloorPlacement[] = []
): EquipmentByZone[] {
  const hasPlacements = placements.length > 0;
  const placedById = new Map(
    placements
      .filter((placement) => placement.placed)
      .map((placement) => [placement.equipmentId, placement])
  );

  const zones = FLOOR_ZONES.map((zone) => {
    const items = equipment.filter((item) => {
      const placement = placedById.get(item.id);
      const zoneName = hasPlacements ? placement?.zone : item.location;
      return zoneName ? normalize(zoneName) === normalize(zone.name) : false;
    });
    return {
      zoneId: zone.id,
      zoneName: zone.name,
      equipmentCount: items.length,
      equipmentNames: items.map((item) => item.name),
    };
  });

  const unplaced = hasPlacements
    ? equipment.filter((item) => !placedById.has(item.id))
    : [];
  if (unplaced.length > 0) {
    zones.push({
      zoneId: "unplaced",
      zoneName: "Sin ubicar en plano",
      equipmentCount: unplaced.length,
      equipmentNames: unplaced.map((item) => item.name),
    });
  }

  return zones;
}

export function getFitnessAnalysis(
  equipment: Equipment[],
  incidents: Incident[],
  occupancyRecords: OccupancyRecord[],
  placements: FloorPlacement[] = [],
  now: Date = new Date()
): FitnessAnalysis {
  const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);

  const available = equipment.filter((item) => item.status === "Disponible").length;
  const maintenance = equipment.filter((item) => item.status === "Mantenimiento").length;
  const outOfService = equipment.filter(
    (item) => item.status === "Fuera de servicio"
  ).length;
  const unavailable = equipment.filter(
    (item) => item.status === "No disponible"
  ).length;
  const openIncidents = incidents.filter(
    (incident) => incident.status === "Abierta"
  ).length;
  const inProgressIncidents = incidents.filter(
    (incident) => incident.status === "En proceso"
  ).length;
  const resolvedIncidents = incidents.filter(
    (incident) => incident.status === "Resuelta"
  ).length;

  const indicators: FitnessIndicators = {
    totalEquipment: equipment.length,
    available,
    maintenance,
    outOfService,
    unavailable,
    openIncidents,
    inProgressIncidents,
    totalPendingIncidents: openIncidents + inProgressIncidents,
    resolvedIncidents,
    safetyIncidents: incidents.filter((incident) => incident.safety).length,
  };

  const equipmentIssues = buildEquipmentIssues(equipment, incidents, nowDate);
  const categoryIssues = buildCategoryIssues(equipment, equipmentIssues);
  const overdue = equipmentIssues.filter(
    (issue) => issue.maintenanceStatus === "overdue"
  );
  const upcoming = equipmentIssues.filter(
    (issue) => issue.maintenanceStatus === "upcoming"
  );
  const unknown = equipmentIssues.filter(
    (issue) => issue.maintenanceStatus === "unknown"
  );
  const safetyIncidents = incidents.filter((incident) => incident.safety);
  const safetyEquipmentIds = new Set(
    safetyIncidents
      .map((incident) => equipmentForIncident(incident, equipment)?.id)
      .filter((id): id is string => Boolean(id))
  );
  const safetyEquipment = equipmentIssues.filter((issue) =>
    safetyEquipmentIds.has(issue.equipment.id)
  );

  const occupancy = buildOccupancyAnalysis(occupancyRecords);
  const incidentTrend = buildIncidentTrend(incidents, nowDate);
  const prediction = buildPrediction(occupancy);
  const equipmentByZone = buildEquipmentByZone(equipment, placements);

  const recommendations: FitnessRecommendation[] = [];
  const addRecommendation = (recommendation: FitnessRecommendation) => {
    if (recommendation.evidence.length > 0) recommendations.push(recommendation);
  };

  if (safetyIncidents.length > 0) {
    const availableSafety = safetyEquipment.filter(
      (issue) => issue.equipment.status === "Disponible"
    );
    addRecommendation({
      id: "safety-equipment",
      title: "Equipos con incidencias de seguridad",
      category: "safety",
      problem: `${countLabel(
        safetyIncidents.length,
        "incidencia está marcada",
        "incidencias están marcadas"
      )} como seguridad y requieren seguimiento prioritario.${
        availableSafety.length > 0
          ? ` Hay ${countLabel(
              availableSafety.length,
              "equipo afectado que aparece como disponible",
              "equipos afectados que aparecen como disponibles"
            )}; ${
              availableSafety.length === 1 ? "debe bloquearse" : "deben bloquearse"
            } de inmediato.`
          : ""
      }`,
      recommendation:
        "Mantén los equipos afectados fuera de servicio hasta la revisión técnica. No autorices su uso sin confirmación del responsable de mantenimiento.",
      priority: "high",
      evidence: safetyIncidents.map((incident) => {
        const issue = safetyEquipment.find(
          (entry) => normalize(entry.equipment.name) === normalize(incident.location)
        );
        return `${incident.location}: ${incident.title} (${incident.status}, ${incident.date}${
          issue?.daysSinceLastOpenIncident !== null &&
          issue?.daysSinceLastOpenIncident !== undefined
            ? `, ${issue.daysSinceLastOpenIncident} días desde la incidencia`
            : ""
        }). Estado actual del equipo: ${issue?.equipment.status ?? "no vinculado"}.`;
      }),
      period: incidentPeriod(safetyIncidents),
      action: { to: "/trainer/floor#incidencias", label: "Ver incidencias" },
      impact: 100,
    });
  }

  if (overdue.length > 0) {
    addRecommendation({
      id: "maintenance-overdue",
      title: "Revisiones de mantenimiento vencidas",
      category: "maintenance",
      problem: `${overdue.length} equipo${
        overdue.length === 1 ? "" : "s"
      } tiene${overdue.length === 1 ? "" : "n"} la próxima revisión anterior a la fecha del análisis.`,
      recommendation:
        "Programa la revisión técnica y actualiza la fecha de próxima revisión. Prioriza los equipos fuera de servicio o con incidencias abiertas.",
      priority: overdue.some(
        (issue) =>
          issue.equipment.status !== "Disponible" || issue.safetyIncidentCount > 0
      )
        ? "high"
        : "medium",
      evidence: overdue.map(
        (issue) =>
          `${issue.equipment.name}: revisión prevista ${issue.equipment.nextMaintenance}; ${
            issue.daysUntilMaintenance !== null
              ? `${Math.abs(issue.daysUntilMaintenance)} días vencida`
              : "fecha no disponible"
          }; estado ${issue.equipment.status}.`
      ),
      period: `A fecha ${formatDate(nowDate)}`,
      action: { to: "/trainer/floor#plano-sala", label: "Consultar equipamiento" },
      impact: 90,
    });
  }

  const categoryPatterns = categoryIssues.filter(
    (category) =>
      category.equipmentCount >= 2 &&
      (category.incidentCount >= 2 || category.overdueMaintenanceCount >= 2)
  );
  for (const category of categoryPatterns.slice(0, 1)) {
    const affected = category.affectedEquipment.slice(0, 4).join(", ");
    const extra =
      category.affectedEquipment.length > 4
        ? ` y ${category.affectedEquipment.length - 4} más`
        : "";
    addRecommendation({
      id: `category-${normalize(category.type)}`,
      title: `Patrón de incidencias en ${category.type}`,
      category: "equipment",
      problem: `${category.type} acumula ${countLabel(
        category.incidentCount,
        "incidencia",
        "incidencias"
      )}, ${countLabel(
        category.safetyIncidentCount,
        "incidencia de seguridad",
        "incidencias de seguridad"
      )} y ${countLabel(
        category.overdueMaintenanceCount,
        "revisión vencida",
        "revisiones vencidas"
      )} entre ${countLabel(category.equipmentCount, "equipo", "equipos")}.`,
      recommendation:
        "Revisa preventivamente la categoría y prioriza los equipos con incidencias o revisiones vencidas. No se propone sustitución sin antigüedad ni historial de reparaciones.",
      priority: category.safetyIncidentCount >= 2 ? "high" : "medium",
      evidence: [
        `Equipos afectados: ${affected}${extra}.`,
        `${countLabel(
          category.overdueMaintenanceCount,
          "revisión vencida",
          "revisiones vencidas"
        )} y ${countLabel(
          category.incidentCount,
          "incidencia registrada",
          "incidencias registradas"
        )}.`,
      ],
      period: "Historial de incidencias y mantenimiento disponible",
      action: { to: "/trainer/floor#plano-sala", label: "Consultar equipamiento" },
      impact: 70,
    });
  }

  if (incidentTrend.direction === "up" && incidentTrend.currentCount >= 2) {
    addRecommendation({
      id: "incident-trend-up",
      title: "Aumento de incidencias recientes",
      category: "equipment",
      problem: `Se ha${incidentTrend.currentCount === 1 ? "" : "n"} registrado ${countLabel(
        incidentTrend.currentCount,
        "incidencia",
        "incidencias"
      )} en los últimos 60 días frente a ${incidentTrend.previousCount} en los 60 anteriores.`,
      recommendation:
        "Revisa las causas de las incidencias recientes y prioriza las de seguridad. La muestra es pequeña; confirma la tendencia con más historial antes de tomar decisiones estructurales.",
      priority: "medium",
      evidence: [
        `Periodo actual (${incidentTrend.currentPeriod}): ${countLabel(
          incidentTrend.currentCount,
          "incidencia",
          "incidencias"
        )}.`,
        `Periodo anterior (${incidentTrend.previousPeriod}): ${countLabel(
          incidentTrend.previousCount,
          "incidencia",
          "incidencias"
        )}.`,
        incidentTrend.note,
      ],
      period: `${incidentTrend.currentPeriod} frente a ${incidentTrend.previousPeriod}`,
      action: { to: "/trainer/floor#incidencias", label: "Ver incidencias" },
      impact: 65,
    });
  }

  const longOutOfService = equipmentIssues.filter(
    (issue) =>
      issue.openIncidentCount > 0 &&
      issue.daysSinceLastOpenIncident !== null &&
      issue.daysSinceLastOpenIncident >= 30 &&
      !safetyEquipmentIds.has(issue.equipment.id)
  );
  for (const issue of longOutOfService.slice(0, 1)) {
    addRecommendation({
      id: `out-of-service-${issue.equipment.id}`,
      title: "Equipo fuera de servicio durante un periodo prolongado",
      category: "maintenance",
      problem: `${issue.equipment.name} acumula ${issue.daysSinceLastOpenIncident} días desde su última incidencia abierta.`,
      recommendation:
        "Revisa el proceso de reparación y la fecha de resolución. Mantén el equipo fuera de servicio hasta la confirmación técnica.",
      priority: "medium",
      evidence: [
        `Estado actual: ${issue.equipment.status}.`,
        `Incidencia: ${issue.lastIncidentTitle ?? "sin título"} (${issue.lastIncidentDate ?? "sin fecha"}).`,
      ],
      period: `Desde ${issue.lastIncidentDate ?? "la incidencia"}`,
      action: { to: "/trainer/floor#incidencias", label: "Ver incidencias" },
      impact: 75,
    });
  }

  const sortedZones = [...occupancy.zones].sort(
    (a, b) => (b.average ?? 0) - (a.average ?? 0)
  );
  const topZone = sortedZones[0] ?? null;
  const bottomZone = sortedZones[sortedZones.length - 1] ?? null;
  const topZoneEquipment = topZone
    ? equipmentByZone.find((zone) => zone.zoneId === topZone.zoneId)
    : null;
  const bottomZoneEquipment = bottomZone
    ? equipmentByZone.find((zone) => zone.zoneId === bottomZone.zoneId)
    : null;

  const topCounts = new Map<string, number>();
  const bottomCounts = new Map<string, number>();
  for (const record of occupancyRecords) {
    const values = FLOOR_ZONES.map((zone) => ({
      id: zone.id,
      value: record.zones[zone.id],
    })).filter((entry): entry is { id: string; value: number } => typeof entry.value === "number");
    if (values.length === 0) continue;
    const max = Math.max(...values.map((entry) => entry.value));
    const min = Math.min(...values.map((entry) => entry.value));
    values
      .filter((entry) => entry.value === max)
      .forEach((entry) => topCounts.set(entry.id, (topCounts.get(entry.id) ?? 0) + 1));
    values
      .filter((entry) => entry.value === min)
      .forEach((entry) => bottomCounts.set(entry.id, (bottomCounts.get(entry.id) ?? 0) + 1));
  }
  const topEntry = [...topCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const bottomEntry = [...bottomCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const topZoneSummary = topEntry
    ? occupancy.zones.find((zone) => zone.zoneId === topEntry[0]) ?? null
    : null;
  const bottomZoneSummary = bottomEntry
    ? occupancy.zones.find((zone) => zone.zoneId === bottomEntry[0]) ?? null
    : null;
  const capacityRecurrentZoneIds = new Set(
    occupancy.zones
      .filter(
        (zone) =>
          zone.capacity !== null && zone.recordsAtOrAboveCapacity >= 2
      )
      .map((zone) => zone.zoneId)
  );
  const averageZoneOccupancy = average(
    occupancy.zones
      .map((zone) => zone.average)
      .filter((value): value is number => value !== null)
  );
  const gapZone =
    averageZoneOccupancy === null
      ? null
      : sortedZones.find((zone) => {
          const zoneEquipment = equipmentByZone.find(
            (item) => item.zoneId === zone.zoneId
          );
          return (
            zone.average !== null &&
            zone.average > averageZoneOccupancy &&
            (zoneEquipment?.equipmentCount ?? 0) <= 1 &&
            !capacityRecurrentZoneIds.has(zone.zoneId)
          );
        }) ?? null;
  const gapZoneEquipment = gapZone
    ? equipmentByZone.find((zone) => zone.zoneId === gapZone.zoneId) ?? null
    : null;

  if (occupancy.hasData) {
    for (const zone of occupancy.zones) {
      if (zone.capacity !== null && zone.recordsAtOrAboveCapacity >= 2) {
        addRecommendation({
          id: `occupancy-capacity-${zone.zoneId}`,
          title: `Saturación recurrente en ${zone.zoneName}`,
          category: "occupancy",
          problem: `La zona alcanza o supera su capacidad configurada (${zone.capacity}) en ${zone.recordsAtOrAboveCapacity} de ${occupancy.recordCount} recuentos.`,
          recommendation:
            "Revisa la distribución y valora un refuerzo de la zona. Valida el aforo configurado y las condiciones de seguridad antes de tomar decisiones.",
          priority: "high",
          evidence: [
            `Capacidad configurada: ${zone.capacity}.`,
            `Media: ${zone.average ?? 0} personas${
              zone.averagePct !== null ? ` (${zone.averagePct}% del aforo)` : ""
            }.`,
            `Máximo: ${zone.max ?? 0} personas${
              zone.maxPct !== null ? ` (${zone.maxPct}% del aforo)` : ""
            }${zone.maxDate ? ` el ${zone.maxDate} a las ${zone.maxTime}` : ""}.`,
          ],
          period: occupancy.period ?? undefined,
          action: { to: "/trainer/floor#control-ocupacion", label: "Ver ocupación" },
          impact: 95,
        });
      } else if (
        zone.capacity !== null &&
        zone.max !== null &&
        zone.max >= zone.capacity
      ) {
        addRecommendation({
          id: `occupancy-peak-${zone.zoneId}`,
          title: `Pico por encima de la capacidad en ${zone.zoneName}`,
          category: "occupancy",
          problem: `El máximo registrado (${zone.max}) alcanza la capacidad configurada (${zone.capacity}) en ${zone.zoneName}.`,
          recommendation:
            "Comprueba si el pico es puntual o se repite. Refuerza la circulación y valora la distribución antes de ampliar equipamiento.",
          priority: "medium",
          evidence: [
            `Máximo registrado: ${zone.max} personas${
              zone.maxPct !== null ? ` (${zone.maxPct}% del aforo)` : ""
            }${zone.maxDate ? ` el ${zone.maxDate} a las ${zone.maxTime}` : ""}.`,
            `Media: ${zone.average ?? 0} personas.`,
          ],
          period: occupancy.period ?? undefined,
          action: { to: "/trainer/floor#control-ocupacion", label: "Ver ocupación" },
          impact: 60,
        });
      }
    }

    if (
      topZoneSummary &&
      topEntry &&
      topEntry[1] >= 2 &&
      occupancy.recordCount >= 3 &&
      topZoneSummary.capacity === null &&
      (topZoneEquipment?.equipmentCount ?? 0) > 1
    ) {
      addRecommendation({
        id: `occupancy-top-${topZoneSummary.zoneId}`,
        title: `Mayor ocupación relativa en ${topZoneSummary.zoneName}`,
        category: "occupancy",
        problem: `Es la zona con más personas en ${topEntry[1]} de ${occupancy.recordCount} recuentos.`,
        recommendation:
          "Revisa la capacidad, la distribución y la circulación. No se puede afirmar saturación porque no hay aforo máximo configurado para esta zona.",
        priority: "medium",
        evidence: [
          `Media: ${topZoneSummary.average ?? 0} personas.`,
          `Máximo: ${topZoneSummary.max ?? 0} personas${
            topZoneSummary.maxDate
              ? ` el ${topZoneSummary.maxDate} a las ${topZoneSummary.maxTime}`
              : ""
          }.`,
          "Sin aforo máximo configurado: la comparación es relativa.",
        ],
        period: occupancy.period ?? undefined,
        action: { to: "/trainer/floor#control-ocupacion", label: "Ver ocupación" },
        impact: 55,
      });
    }

    if (
      occupancy.recordCount >= 3 &&
      occupancy.peakHours.length > 0 &&
      occupancy.peakDays.length > 0
    ) {
      const hours = occupancy.peakHours.map((entry) => entry.hour).join(", ");
      const days = occupancy.peakDays.map((entry) => entry.weekday).join(", ");
      addRecommendation({
        id: "occupancy-peak-pattern",
        title: "Patrón de mayor afluencia",
        category: "occupancy",
        problem: `La mayor afluencia histórica se concentra los ${days} alrededor de las ${hours}.`,
        recommendation:
          "Planifica la presencia del instructor y los recursos de sala en esa franja. Confirma el patrón con más recuentos antes de cambiar horarios o plantilla.",
        priority: "low",
        evidence: [
          `Media por hora: ${occupancy.peakHours
            .map((entry) => `${entry.hour} → ${entry.averageTotal} personas`)
            .join("; ")}.`,
          `Media por día: ${occupancy.peakDays
            .map((entry) => `${entry.weekday} → ${entry.averageTotal} personas`)
            .join("; ")}.`,
          `Calculado sobre ${occupancy.recordCount} recuentos.`,
        ],
        period: occupancy.period ?? undefined,
        action: { to: "/trainer/floor#control-ocupacion", label: "Ver ocupación" },
        impact: 45,
      });
    }

    const upTrend = [...occupancy.trends]
      .filter(
        (trend) =>
          trend.direction === "up" &&
          !capacityRecurrentZoneIds.has(trend.zoneId) &&
          !(gapZone && trend.zoneId === gapZone.zoneId)
      )
      .sort((a, b) => (b.changePct ?? 0) - (a.changePct ?? 0))[0];
    if (upTrend) {
      addRecommendation({
        id: `occupancy-trend-up-${upTrend.zoneId}`,
        title: `Tendencia al alza en ${upTrend.zoneName}`,
        category: "occupancy",
        problem: `La ocupación media de ${upTrend.zoneName} ha aumentado respecto a la semana anterior.`,
        recommendation:
          "Revisa la capacidad y la distribución de la zona. Confirma la tendencia con más semanas antes de tomar decisiones estructurales.",
        priority: "medium",
        evidence: [upTrend.evidence],
        period: `${upTrend.currentPeriod} frente a ${upTrend.previousPeriod}`,
        action: { to: "/trainer/floor#control-ocupacion", label: "Ver ocupación" },
        impact: 58,
      });
    }

    const downTrend = [...occupancy.trends]
      .filter((trend) => trend.direction === "down")
      .sort((a, b) => (a.changePct ?? 0) - (b.changePct ?? 0))[0];
    if (downTrend) {
      addRecommendation({
        id: `occupancy-trend-down-${downTrend.zoneId}`,
        title: `Tendencia a la baja en ${downTrend.zoneName}`,
        category: "occupancy",
        problem: `La ocupación media de ${downTrend.zoneName} ha disminuido respecto a la semana anterior.`,
        recommendation:
          "Estudia si parte del equipamiento o del espacio puede redistribuirse. Confirma la tendencia con más semanas antes de proponer cambios.",
        priority: "low",
        evidence: [downTrend.evidence],
        period: `${downTrend.currentPeriod} frente a ${downTrend.previousPeriod}`,
        action: { to: "/trainer/floor#control-ocupacion", label: "Ver ocupación" },
        impact: 35,
      });
    }

    if (gapZone && averageZoneOccupancy !== null) {
      addRecommendation({
        id: `utilization-add-${gapZone.zoneId}`,
        title: `Estudiar incorporación de equipamiento en ${gapZone.zoneName}`,
        category: "utilization",
        problem: `La zona tiene una ocupación media de ${
          gapZone.average ?? 0
        } personas, por encima de la media de zonas (${averageZoneOccupancy}), y solo tiene ${countLabel(
          gapZoneEquipment?.equipmentCount ?? 0,
          "equipo registrado",
          "equipos registrados"
        )}.`,
        recommendation:
          "Estudia una unidad adicional o una redistribución desde zonas con menor ocupación relativa. Valida el uso individual por máquina y las dimensiones antes de decidir.",
        priority: "medium",
        evidence: [
          `Media de la zona: ${gapZone.average ?? 0} personas; máximo: ${gapZone.max ?? 0}.`,
          `Media del conjunto de zonas: ${averageZoneOccupancy} personas.`,
          `${countLabel(
            gapZoneEquipment?.equipmentCount ?? 0,
            "equipo",
            "equipos"
          )}: ${
            gapZoneEquipment?.equipmentNames.join(", ") || "sin equipamiento registrado"
          }.`,
          "No hay datos de uso individual por máquina.",
        ],
        period: occupancy.period ?? undefined,
        action: { to: "/trainer/floor#plano-sala", label: "Consultar plano" },
        impact: 60,
      });
    }

    if (
      bottomZoneSummary &&
      bottomEntry &&
      bottomEntry[1] >= 2 &&
      occupancy.recordCount >= 3 &&
      (bottomZoneEquipment?.equipmentCount ?? 0) >= 2
    ) {
      addRecommendation({
        id: `utilization-relocate-${bottomZoneSummary.zoneId}`,
        title: `Estudiar reubicación de equipamiento de ${bottomZoneSummary.zoneName}`,
        category: "utilization",
        problem: `La zona presenta la menor ocupación relativa y contiene ${
          bottomZoneEquipment?.equipmentCount ?? 0
        } equipos registrados.`,
        recommendation:
          "Estudia mover parte del equipamiento hacia zonas con mayor demanda. Es una propuesta consultiva: no se modifica el plano automáticamente.",
        priority: "low",
        evidence: [
          `Es la zona con menos personas en ${bottomEntry[1]} de ${occupancy.recordCount} recuentos.`,
          `Media: ${bottomZoneSummary.average ?? 0} personas; máximo: ${bottomZoneSummary.max ?? 0}.`,
          `${bottomZoneEquipment?.equipmentCount ?? 0} equipos: ${
            bottomZoneEquipment?.equipmentNames.join(", ") || "sin equipamiento registrado"
          }.`,
        ],
        period: occupancy.period ?? undefined,
        action: { to: "/trainer/floor#plano-sala", label: "Consultar plano" },
        impact: 40,
      });
    }
  }

  const proposals: ReorganizationProposal[] = [];
  if (occupancy.hasData && topZoneSummary && topEntry && topEntry[1] >= 2) {
    proposals.push({
      id: `proposal-top-${topZoneSummary.zoneId}`,
      zone: topZoneSummary.zoneName,
      problem: `Concentra la mayor ocupación relativa en ${topEntry[1]} de ${occupancy.recordCount} recuentos.`,
      evidence: [
        `Media: ${topZoneSummary.average ?? 0} personas; máximo: ${topZoneSummary.max ?? 0}.`,
        `${countLabel(
          topZoneEquipment?.equipmentCount ?? 0,
          "equipo",
          "equipos"
        )} en la zona.`,
        topZoneSummary.capacity === null
          ? "Sin aforo máximo configurado."
          : `Capacidad configurada: ${topZoneSummary.capacity}.`,
      ],
      change:
        "Revisar la distribución en el plano y estudiar el traslado de equipamiento desde zonas con menor ocupación relativa, sin definir posiciones exactas.",
      benefit:
        "Mejorar la circulación y equilibrar la demanda entre zonas con datos de ocupación.",
      limitations:
        "No hay dimensiones reales, restricciones de espacio ni uso individual por máquina. La propuesta es consultiva y requiere validación y aprobación.",
      action: { to: "/trainer/floor#plano-sala", label: "Consultar plano actual" },
    });
  }
  if (
    occupancy.hasData &&
    gapZone &&
    averageZoneOccupancy !== null &&
    gapZone.zoneId !== topZoneSummary?.zoneId
  ) {
    proposals.push({
      id: `proposal-gap-${gapZone.zoneId}`,
      zone: gapZone.zoneName,
      problem: `Presenta una ocupación media de ${
        gapZone.average ?? 0
      } personas, por encima de la media de zonas (${averageZoneOccupancy}), y solo tiene ${
        gapZoneEquipment?.equipmentCount ?? 0
      } equipos registrados.`,
      evidence: [
        `Media: ${gapZone.average ?? 0} personas; máximo: ${gapZone.max ?? 0}.`,
        `Media del conjunto de zonas: ${averageZoneOccupancy} personas.`,
        `${gapZoneEquipment?.equipmentCount ?? 0} equipos: ${
          gapZoneEquipment?.equipmentNames.join(", ") || "sin equipamiento registrado"
        }.`,
        gapZone.capacity === null
          ? "Sin aforo máximo configurado."
          : `Capacidad configurada: ${gapZone.capacity}.`,
      ],
      change:
        "Estudiar la incorporación de equipamiento o la redistribución desde zonas con menor ocupación relativa, sin definir posiciones exactas.",
      benefit:
        "Atender la demanda relativa de la zona y equilibrar la distribución entre zonas.",
      limitations:
        "No hay dimensiones reales, restricciones de espacio ni uso individual por máquina. La propuesta es consultiva y requiere validación y aprobación.",
      action: { to: "/trainer/floor#plano-sala", label: "Consultar plano actual" },
    });
  }
  if (
    occupancy.hasData &&
    bottomZoneSummary &&
    bottomEntry &&
    bottomEntry[1] >= 2 &&
    (bottomZoneEquipment?.equipmentCount ?? 0) >= 2
  ) {
    proposals.push({
      id: `proposal-bottom-${bottomZoneSummary.zoneId}`,
      zone: bottomZoneSummary.zoneName,
      problem: `Presenta la menor ocupación relativa en ${bottomEntry[1]} de ${occupancy.recordCount} recuentos y contiene ${bottomZoneEquipment?.equipmentCount ?? 0} equipos.`,
      evidence: [
        `Media: ${bottomZoneSummary.average ?? 0} personas; máximo: ${bottomZoneSummary.max ?? 0}.`,
        `${bottomZoneEquipment?.equipmentCount ?? 0} equipos: ${
          bottomZoneEquipment?.equipmentNames.join(", ") || "sin equipamiento registrado"
        }.`,
      ],
      change:
        "Estudiar la reubicación de parte del equipamiento hacia zonas con mayor demanda, manteniendo la propuesta a nivel de zona.",
      benefit:
        "Aprovechar mejor el espacio y reducir concentraciones innecesarias en otras zonas.",
      limitations:
        "Requiere validar dimensiones, instalaciones y restricciones de circulación. No se proponen movimientos exactos ni cambios automáticos.",
      action: { to: "/trainer/floor#plano-sala", label: "Consultar plano actual" },
    });
  }

  const priorityRank: Record<FitnessPriority, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  const uniqueRecommendations = [
    ...new Map(
      [...recommendations]
        .sort(
          (a, b) =>
            priorityRank[a.priority] - priorityRank[b.priority] ||
            b.impact - a.impact
        )
        .map((recommendation) => [recommendation.id, recommendation])
    ).values(),
  ];
  const topRecommendations = uniqueRecommendations.slice(0, 3);

  const incidentEquipment = equipmentIssues.filter(
    (issue) => issue.incidentCount > 0
  );
  const replacementNames = incidentEquipment
    .map((issue) => issue.equipment.name)
    .join(", ");
  const replacementAssessment =
    incidentEquipment.length === 0
      ? "No hay incidencias por equipo suficientes para valorar una sustitución."
      : `No se puede determinar si conviene sustituir ${replacementNames}: falta la fecha de alta/antigüedad y las fechas de reparación. Las incidencias registradas por equipo son ${incidentEquipment
          .map((issue) => `${issue.equipment.name}: ${issue.incidentCount}`)
          .join("; ")}. No se recomienda sustituir solo por acumular incidencias.`;

  const resolutionAssessment =
    "No se puede calcular el tiempo medio de resolución ni el tiempo acumulado fuera de servicio: las incidencias no guardan fecha de resolución. Solo se muestran los días transcurridos desde las incidencias aún abiertas.";

  const individualUsageAssessment =
    "Solo existen recuentos generales por zona. No hay datos de uso individual por máquina, por lo que no se puede afirmar qué equipo se utiliza más, qué unidades adicionales son necesarias ni qué equipamiento podría retirarse solo con esta información.";

  const capacityZoneNames = occupancy.zones
    .filter((zone) => zone.capacity !== null)
    .map((zone) => `${zone.zoneName} (${zone.capacity})`);

  const dataCoverage = {
    available: [
      `Inventario de ${equipment.length} equipos con estado, tipo, ubicación y fechas de mantenimiento.`,
      `${countLabel(
        incidents.length,
        "incidencia registrada",
        "incidencias registradas"
      )} (${countLabel(openIncidents, "abierta", "abiertas")}, ${countLabel(
        inProgressIncidents,
        "en proceso",
        "en proceso"
      )}, ${countLabel(resolvedIncidents, "resuelta", "resueltas")}).`,
      `Plano de sala con ${FLOOR_ZONES.length} zonas y distribución de equipamiento.`,
      `Fechas de última y próxima revisión de ${
        equipment.filter((item) => item.nextMaintenance).length
      } equipos.`,
      capacityZoneNames.length > 0
        ? `Capacidad configurada: ${capacityZoneNames.join(", ")}.`
        : "No hay capacidades máximas configuradas para las zonas del plano.",
      occupancy.hasData
        ? `Recuentos de ocupación: ${countLabel(
            occupancy.recordCount,
            "recuento",
            "recuentos"
          )} en ${countLabel(occupancy.dateCount, "fecha", "fechas")} (sesión actual).`
        : "Sin recuentos de ocupación en la sesión actual.",
    ],
    missing: [
      "Fecha de alta y antigüedad del equipamiento.",
      "Fecha de resolución de incidencias y tiempo medio de reparación.",
      "Uso individual por máquina.",
      "Aforo máximo de las zonas sin capacidad configurada.",
      "Historial completo de mantenimiento (solo última y próxima revisión).",
      "Costes de adquisición y mantenimiento.",
      "Persistencia backend de estados, incidencias y ocupación.",
    ],
  };

  return {
    indicators,
    priority: topRecommendations[0] ?? null,
    recommendations: topRecommendations,
    otherRecommendations: uniqueRecommendations.slice(3),
    equipmentIssues,
    categoryIssues,
    maintenance: { overdue, upcoming, unknown },
    safety: { incidents: safetyIncidents, equipment: safetyEquipment },
    occupancy,
    incidentTrend,
    prediction,
    proposals,
    equipmentByZone,
    assessments: {
      replacement: replacementAssessment,
      resolution: resolutionAssessment,
      individualUsage: individualUsageAssessment,
    },
    dataCoverage,
    analyzedAt: `${formatDate(nowDate)} · ${now.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    })}`,
  };
}
