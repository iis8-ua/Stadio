import type { Equipment, EquipmentStatus } from "../../types";
import { equipment } from "../../data/employees";

export const FLOOR_WIDTH = 1000;
export const FLOOR_HEIGHT = 700;

export interface FloorZone {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
}

export interface FloorPlacement {
  equipmentId: string;
  x: number;
  y: number;
  rotation: number;
  zone: string;
  placed: boolean;
}

export const FLOOR_ZONES: FloorZone[] = [
  {
    id: "cardio",
    name: "Zona cardio",
    x: 30,
    y: 30,
    width: 310,
    height: 290,
    fill: "#eff6ff",
    stroke: "#bfdbfe",
  },
  {
    id: "pesas",
    name: "Zona pesas",
    x: 370,
    y: 30,
    width: 310,
    height: 290,
    fill: "#f5f3ff",
    stroke: "#ddd6fe",
  },
  {
    id: "pierna",
    name: "Zona pierna",
    x: 710,
    y: 30,
    width: 260,
    height: 290,
    fill: "#fffbeb",
    stroke: "#fde68a",
  },
  {
    id: "spinning",
    name: "Sala spinning",
    x: 30,
    y: 350,
    width: 310,
    height: 320,
    fill: "#ecfdf5",
    stroke: "#a7f3d0",
  },
  {
    id: "funcional",
    name: "Zona funcional",
    x: 370,
    y: 350,
    width: 600,
    height: 320,
    fill: "#f8fafc",
    stroke: "#e2e8f0",
  },
];

export const STATUS_COLORS: Record<EquipmentStatus, string> = {
  Disponible: "#16a34a",
  Mantenimiento: "#f59e0b",
  "Fuera de servicio": "#d71920",
  "No disponible": "#6b7280",
};

export const STATUS_LABELS: Record<EquipmentStatus, string> = {
  Disponible: "Disponible",
  Mantenimiento: "En mantenimiento",
  "Fuera de servicio": "Fuera de servicio",
  "No disponible": "No disponible",
};

const INITIAL_PLACEMENTS: FloorPlacement[] = [
  { equipmentId: "eq1", x: 440, y: 105, rotation: 0, zone: "Zona pesas", placed: true },
  { equipmentId: "eq2", x: 100, y: 105, rotation: 0, zone: "Zona cardio", placed: true },
  { equipmentId: "eq3", x: 245, y: 105, rotation: 0, zone: "Zona cardio", placed: true },
  { equipmentId: "eq4", x: 790, y: 110, rotation: 0, zone: "Zona pierna", placed: true },
  { equipmentId: "eq5", x: 585, y: 115, rotation: 0, zone: "Zona pesas", placed: true },
  { equipmentId: "eq6", x: 100, y: 235, rotation: 0, zone: "Zona cardio", placed: true },
  { equipmentId: "eq7", x: 445, y: 235, rotation: 0, zone: "Zona pesas", placed: true },
  { equipmentId: "eq8", x: 115, y: 450, rotation: 0, zone: "Sala spinning", placed: true },
  { equipmentId: "eq9", x: 245, y: 235, rotation: 0, zone: "Zona cardio", placed: true },
];

const STORAGE_KEY = "stadio.gymFloorPlan";

function zoneByName(name: string): FloorZone | undefined {
  return FLOOR_ZONES.find((zone) => zone.name === name);
}

/** Posición orientativa dentro de una zona para equipos nuevos o recolocados. */
export function zoneDefaultPosition(zoneName: string, slot = 0): { x: number; y: number } {
  const zone = zoneByName(zoneName) ?? FLOOR_ZONES[0];
  const columns = Math.max(1, Math.floor((zone.width - 80) / 145));
  const col = slot % columns;
  const row = Math.floor(slot / columns);
  return {
    x: zone.x + 85 + col * 145,
    y: zone.y + 85 + row * 110,
  };
}

export function zoneNameForPoint(x: number, y: number): string | null {
  return FLOOR_ZONES.find(
    (zone) =>
      x >= zone.x && x <= zone.x + zone.width && y >= zone.y && y <= zone.y + zone.height
  )?.name ?? null;
}

function defaultPlacement(item: Equipment, index: number): FloorPlacement {
  const existing = INITIAL_PLACEMENTS.find((placement) => placement.equipmentId === item.id);
  if (existing) return { ...existing };
  const position = zoneDefaultPosition(item.location, index);
  return {
    equipmentId: item.id,
    x: position.x,
    y: position.y,
    rotation: 0,
    zone: item.location,
    placed: true,
  };
}

export function initialPlacements(): FloorPlacement[] {
  return equipment.map((item, index) => defaultPlacement(item, index));
}

export function loadPlacements(): FloorPlacement[] {
  if (typeof window === "undefined") return initialPlacements();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialPlacements();
    const stored = JSON.parse(raw) as FloorPlacement[];
    if (!Array.isArray(stored)) return initialPlacements();
    return equipment.map((item, index) => {
      const saved = stored.find((placement) => placement.equipmentId === item.id);
      return saved ? { ...defaultPlacement(item, index), ...saved } : defaultPlacement(item, index);
    });
  } catch {
    return initialPlacements();
  }
}

/**
 * Persistencia local de demostración. No sustituye a una API de distribución:
 * en producción deberá sincronizarse con el backend.
 */
export function savePlacements(placements: FloorPlacement[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(placements));
    return true;
  } catch {
    return false;
  }
}

export function clearStoredPlacements(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* almacenamiento no disponible */
  }
}

export function equipmentById(id: string): Equipment | undefined {
  return equipment.find((item) => item.id === id);
}
