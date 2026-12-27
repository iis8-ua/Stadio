import { useSyncExternalStore } from "react";

export interface CommunityLevel {
  id: string;
  level: number;
  name: string;
  minPoints: number;
  description: string;
  color: string;
  active: boolean;
  order: number;
}

export interface LevelProgressInfo {
  level: number;
  name: string;
  current: number;
  need: number;
  pct: number;
  nextLevel?: CommunityLevel;
}

const STORAGE_KEY = "stadio.communityLevels.v1";

export const DEFAULT_COMMUNITY_LEVELS: CommunityLevel[] = [
  { id: "level-1", level: 1, name: "Principiante", minPoints: 0, description: "Empieza a construir tu constancia.", color: "#94a3b8", active: true, order: 0 },
  { id: "level-2", level: 2, name: "Activo", minPoints: 500, description: "Ya estás en movimiento.", color: "#22c55e", active: true, order: 1 },
  { id: "level-3", level: 3, name: "Constante", minPoints: 1500, description: "La constancia empieza a dar resultados.", color: "#0ea5e9", active: true, order: 2 },
  { id: "level-4", level: 4, name: "Comprometido", minPoints: 3000, description: "Tu compromiso marca la diferencia.", color: "#6366f1", active: true, order: 3 },
  { id: "level-5", level: 5, name: "Avanzado", minPoints: 5000, description: "Nivel avanzado de participación.", color: "#a855f7", active: true, order: 4 },
  { id: "level-6", level: 6, name: "Experto", minPoints: 8000, description: "Dominio y experiencia en la comunidad.", color: "#f59e0b", active: true, order: 5 },
  { id: "level-7", level: 7, name: "Élite", minPoints: 12000, description: "El nivel más alto de STADIO.", color: "#d71920", active: true, order: 6 },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function normalize(value: unknown): CommunityLevel[] {
  if (!Array.isArray(value)) return DEFAULT_COMMUNITY_LEVELS.map((level) => ({ ...level }));
  const levels = value.filter(isRecord).flatMap((raw, index) => {
    if (typeof raw.id !== "string" || typeof raw.name !== "string") return [];
    const minPoints = typeof raw.minPoints === "number" && raw.minPoints >= 0 ? raw.minPoints : 0;
    return [{
      id: raw.id,
      level: typeof raw.level === "number" ? raw.level : index + 1,
      name: raw.name,
      minPoints,
      description: typeof raw.description === "string" ? raw.description : "",
      color: typeof raw.color === "string" ? raw.color : "#d71920",
      active: raw.active !== false,
      order: typeof raw.order === "number" ? raw.order : index,
    }];
  });
  return levels.length > 0 ? levels.sort((a, b) => a.order - b.order) : DEFAULT_COMMUNITY_LEVELS.map((level) => ({ ...level }));
}

function read(): CommunityLevel[] {
  if (typeof window === "undefined") return normalize(null);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw) as unknown) : normalize(null);
  } catch {
    return normalize(null);
  }
}

let levels: CommunityLevel[] = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(levels));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function getCommunityLevels(): CommunityLevel[] {
  return levels;
}

export function useCommunityLevels(): CommunityLevel[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getCommunityLevels,
    getCommunityLevels
  );
}

export function saveCommunityLevel(level: CommunityLevel): void {
  levels = levels.some((item) => item.id === level.id)
    ? levels.map((item) => (item.id === level.id ? level : item))
    : [...levels, level];
  levels = levels.sort((a, b) => a.order - b.order).map((item, index) => ({
    ...item,
    level: index + 1,
    order: index,
  }));
  persist();
  emit();
}

export function deleteCommunityLevel(id: string): { ok: boolean; error?: string } {
  const target = levels.find((level) => level.id === id);
  if (!target) return { ok: false, error: "El nivel no existe." };
  const remaining = levels.filter((level) => level.id !== id);
  if (remaining.filter((level) => level.active).length === 0) {
    return { ok: false, error: "Debe existir al menos un nivel activo." };
  }
  if (!remaining.some((level) => level.active && level.minPoints === 0)) {
    return { ok: false, error: "El primer nivel activo debe tener 0 puntos." };
  }
  levels = remaining.sort((a, b) => a.order - b.order);
  persist();
  emit();
  return { ok: true };
}

export function moveCommunityLevel(id: string, direction: -1 | 1): void {
  const ordered = [...levels].sort((a, b) => a.order - b.order);
  const index = ordered.findIndex((level) => level.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= ordered.length) return;
  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  levels = ordered.map((level, order) => ({ ...level, order, level: order + 1 }));
  persist();
  emit();
}

export function validateCommunityLevels(list: CommunityLevel[]): string | null {
  const active = list.filter((level) => level.active).sort((a, b) => a.minPoints - b.minPoints);
  if (active.length === 0) return "Debe existir al menos un nivel activo.";
  if (active[0].minPoints !== 0) return "El primer nivel activo debe tener 0 puntos.";
  for (let index = 1; index < active.length; index += 1) {
    if (active[index].minPoints <= active[index - 1].minPoints) {
      return "Los umbrales de puntos deben ser crecientes y no duplicarse.";
    }
  }
  return null;
}

export function getLevelInfo(points: number, list = levels): LevelProgressInfo {
  const active = list.filter((level) => level.active).sort((a, b) => a.minPoints - b.minPoints);
  const safePoints = Math.max(0, Math.floor(points));
  const current = active.filter((level) => level.minPoints <= safePoints).at(-1) ?? active[0];
  const next = active.find((level) => level.minPoints > safePoints);
  const need = next ? next.minPoints - current.minPoints : 0;
  const currentPoints = safePoints - current.minPoints;
  return {
    level: current.level,
    name: current.name,
    current: currentPoints,
    need: need || currentPoints || 1,
    pct: next ? Math.min(100, Math.round((currentPoints / need) * 100)) : 100,
    nextLevel: next,
  };
}
