import { FLOOR_ZONES, type FloorZone } from "./floorPlanData";

/**
 * Recuento manual de ocupación de una hora concreta.
 * `zones` está indexado por el id de la zona del plano.
 *
 * Datos temporales en memoria. Para la futura integración con Laravel se
 * necesitarán, como mínimo:
 * - GET /api/facilities/occupancy?date=YYYY-MM-DD
 * - POST /api/facilities/occupancy
 * - PUT/PATCH /api/facilities/occupancy/{id}
 * - GET /api/facilities/zones (id, nombre y, opcionalmente, aforo máximo)
 *
 * El POST/PUT debe enviar `date`, `time`, `instructor_id` y una colección de
 * zonas con `zone_id` y `people`. La respuesta debe devolver el recuento con
 * su `id` y el instructor resuelto.
 */
export interface OccupancyRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  instructorId: string;
  instructorName: string;
  zones: Record<string, number>;
}

export function totalPeople(record: OccupancyRecord): number {
  return Object.values(record.zones).reduce((total, people) => total + people, 0);
}

export function zoneName(zoneId: string): string {
  return FLOOR_ZONES.find((zone) => zone.id === zoneId)?.name ?? zoneId;
}

export interface ZoneOccupancy {
  id: string;
  name: string;
  people: number;
}

export function maxZones(record: OccupancyRecord, zones: FloorZone[] = FLOOR_ZONES): ZoneOccupancy[] {
  const entries = zones.flatMap((zone) => {
    const people = record.zones[zone.id];
    return typeof people === "number" ? [{ id: zone.id, name: zone.name, people }] : [];
  });
  if (entries.length === 0) return [];
  const max = Math.max(...entries.map((entry) => entry.people));
  return entries.filter((entry) => entry.people === max);
}

export function minZones(record: OccupancyRecord, zones: FloorZone[] = FLOOR_ZONES): ZoneOccupancy[] {
  const entries = zones.flatMap((zone) => {
    const people = record.zones[zone.id];
    return typeof people === "number" ? [{ id: zone.id, name: zone.name, people }] : [];
  });
  if (entries.length === 0) return [];
  const min = Math.min(...entries.map((entry) => entry.people));
  return entries.filter((entry) => entry.people === min);
}

export function recordsForDate(records: OccupancyRecord[], date: string): OccupancyRecord[] {
  return records
    .filter((record) => record.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function latestRecord(records: OccupancyRecord[]): OccupancyRecord | null {
  if (records.length === 0) return null;
  const sorted = [...records].sort((a, b) =>
    `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
  );
  return sorted[sorted.length - 1];
}
