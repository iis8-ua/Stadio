import { totalPeople, type OccupancyRecord } from "./occupancyData";

export type OccupancyMetric = "average" | "peak" | "records";

export interface OccupancyPeakRecord {
  date: string;
  time: string;
  people: number;
}

export interface MonthlyOccupancySummary {
  monthKey: string;
  year: number;
  /** Mes 0-based. */
  month: number;
  label: string;
  shortLabel: string;
  recordCount: number;
  totalPeople: number;
  averagePeople: number;
  peakPeople: number;
  minPeople: number;
  peakRecord: OccupancyPeakRecord | null;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateParts(date: string): { year: number; month: number } | null {
  const match = ISO_DATE_RE.exec(date);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { year, month };
}

function monthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function monthLabel(year: number, month: number): string {
  const text = new Date(year, month, 1).toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });
  return capitalize(text);
}

function monthShortLabel(year: number, month: number): string {
  const text = new Date(year, month, 1)
    .toLocaleDateString("es-ES", { month: "short" })
    .replace(".", "");
  return capitalize(text);
}

/** Personas del recuento para el total o para una zona concreta. */
export function occupancyPeopleForRecord(
  record: OccupancyRecord,
  zoneId = "total"
): number | null {
  if (zoneId === "total") return totalPeople(record);
  const value = record.zones[zoneId];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function getAvailableOccupancyYears(records: OccupancyRecord[]): number[] {
  const years = new Set<number>();
  for (const record of records) {
    const parts = parseDateParts(record.date);
    if (parts) years.add(parts.year);
  }
  return [...years].sort((a, b) => b - a);
}

export function getMonthlyOccupancy(
  records: OccupancyRecord[],
  options: { year?: number; zoneId?: string } = {}
): MonthlyOccupancySummary[] {
  const { year, zoneId = "total" } = options;
  const groups = new Map<
    string,
    {
      year: number;
      month: number;
      entries: { value: number; date: string; time: string }[];
    }
  >();

  for (const record of records) {
    const parts = parseDateParts(record.date);
    if (!parts) continue;
    if (year !== undefined && parts.year !== year) continue;
    const value = occupancyPeopleForRecord(record, zoneId);
    if (value === null) continue;
    const key = monthKey(parts.year, parts.month);
    const group = groups.get(key) ?? {
      year: parts.year,
      month: parts.month,
      entries: [],
    };
    group.entries.push({ value, date: record.date, time: record.time });
    groups.set(key, group);
  }

  return [...groups.entries()]
    .map(([key, group]) => {
      const values = group.entries.map((entry) => entry.value);
      const total = values.reduce((sum, value) => sum + value, 0);
      const peakEntry = group.entries.reduce((best, entry) =>
        entry.value > best.value ? entry : best
      );
      return {
        monthKey: key,
        year: group.year,
        month: group.month,
        label: monthLabel(group.year, group.month),
        shortLabel: monthShortLabel(group.year, group.month),
        recordCount: group.entries.length,
        totalPeople: total,
        averagePeople: Math.round((total / group.entries.length) * 10) / 10,
        peakPeople: Math.max(...values),
        minPeople: Math.min(...values),
        peakRecord: {
          date: peakEntry.date,
          time: peakEntry.time,
          people: peakEntry.value,
        },
      };
    })
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}
