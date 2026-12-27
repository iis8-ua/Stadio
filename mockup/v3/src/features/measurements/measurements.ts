import { useSyncExternalStore } from "react";

/**
 * Medidas corporales del cliente. La única obligatoria es el peso; el resto
 * (perímetros y masa magra) son opcionales. Se persisten en localStorage.
 */
export interface Measurement {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number;
  waist?: number;
  leanMass?: number;
  neck?: number;
  shoulder?: number;
  chest?: number;
  bicepsLeft?: number;
  bicepsRight?: number;
  forearmLeft?: number;
  forearmRight?: number;
  abdomen?: number;
  hips?: number;
  thighLeft?: number;
  thighRight?: number;
  calfLeft?: number;
  calfRight?: number;
}

const STORAGE_KEY = "stadio.measurements";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function iso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return iso(new Date());
}

/** Historial de ejemplo: ~14 meses con el peso bajando de forma progresiva. */
function seedMeasurements(): Measurement[] {
  const out: Measurement[] = [];
  const start = new Date(2025, 7, 5); // agosto 2025
  const end = new Date(2026, 8, 20); // septiembre 2026
  let i = 0;

  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 21)) {
    const date = iso(d);
    const record: Measurement = {
      id: `m-seed-${date}`,
      date,
      weight: Math.round((82 - i * 0.35) * 10) / 10,
    };
    if (i % 2 === 0) {
      record.waist = Math.round((88 - i * 0.4) * 10) / 10;
      record.abdomen = Math.round((92 - i * 0.4) * 10) / 10;
      record.chest = Math.round((101 + i * 0.1) * 10) / 10;
      record.hips = Math.round((98 - i * 0.3) * 10) / 10;
    }
    if (i % 5 === 0) {
      record.leanMass = Math.round((61 + i * 0.12) * 10) / 10;
      record.neck = 38;
      record.shoulder = 118;
      record.bicepsLeft = 34;
      record.bicepsRight = 34.5;
      record.forearmLeft = 28;
      record.forearmRight = 28;
      record.thighLeft = 58;
      record.thighRight = 58;
      record.calfLeft = 38;
      record.calfRight = 38;
    }
    out.push(record);
    i += 1;
  }

  return out;
}

function read(): Measurement[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Measurement[];
    }
  } catch {
    /* almacenamiento no disponible */
  }
  return seedMeasurements();
}

let measurements: Measurement[] = read();
let seq = 0;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(measurements));
  } catch {
    /* almacenamiento no disponible */
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getMeasurements(): Measurement[] {
  return measurements;
}

/** Añade una medida (peso obligatorio en la UI); el id se genera aquí. */
export function addMeasurement(data: Omit<Measurement, "id">): void {
  seq += 1;
  const record: Measurement = { id: `m-${data.date}-${seq}`, ...data };
  measurements = [...measurements, record].sort((a, b) => a.date.localeCompare(b.date));
  persist();
  emit();
}

export function useMeasurements(): Measurement[] {
  return useSyncExternalStore(subscribe, getMeasurements, getMeasurements);
}
