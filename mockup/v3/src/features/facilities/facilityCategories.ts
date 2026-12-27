import { useSyncExternalStore } from "react";
import { getEquipmentState, updateEquipment } from "./facilitiesStore";
import {
  getFacilitySpaces,
  renameFacilitySpaceCategory,
} from "./spacesStore";

export type FacilityCategoryKind = "equipment" | "space";

interface FacilityCategoryState {
  equipment: string[];
  spaces: string[];
}

const STORAGE_KEY = "stadio.facilityCategories.v1";

export const DEFAULT_EQUIPMENT_CATEGORIES = [
  "Máquinas de musculación",
  "Equipamiento cardiovascular",
  "Pesas y mancuernas",
  "Bancos y soportes",
  "Material deportivo",
  "Otros",
  "Cardio",
  "Máquina",
  "Banco",
  "Libre",
  "Musculación",
  "Estiramientos",
];

export const DEFAULT_SPACE_CATEGORIES = [
  "Sala deportiva",
  "Pista de pádel",
  "Pista de tenis",
  "Piscina",
  "Vestuario",
  "Zona común",
  "Sauna",
  "Parque infantil",
  "Otro",
];

function normalizeList(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback];
  const list = [
    ...new Set(
      value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ];
  return list.length > 0 ? list : [...fallback];
}

function read(): FacilityCategoryState {
  const fallback: FacilityCategoryState = {
    equipment: [...DEFAULT_EQUIPMENT_CATEGORIES],
    spaces: [...DEFAULT_SPACE_CATEGORIES],
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return fallback;
    const source = parsed as Partial<FacilityCategoryState>;
    return {
      equipment: normalizeList(source.equipment, DEFAULT_EQUIPMENT_CATEGORIES),
      spaces: normalizeList(source.spaces, DEFAULT_SPACE_CATEGORIES),
    };
  } catch {
    return fallback;
  }
}

let state: FacilityCategoryState = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

export function getFacilityCategories(kind: FacilityCategoryKind): string[] {
  return kind === "equipment" ? state.equipment : state.spaces;
}

export function useFacilityCategories(kind: FacilityCategoryKind): string[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => getFacilityCategories(kind),
    () => getFacilityCategories(kind)
  );
}

function categoriesFor(kind: FacilityCategoryKind): string[] {
  return kind === "equipment" ? state.equipment : state.spaces;
}

function keyFor(kind: FacilityCategoryKind): keyof FacilityCategoryState {
  return kind === "equipment" ? "equipment" : "spaces";
}

function validateLabel(
  kind: FacilityCategoryKind,
  label: string,
  ignoreLabel?: string
): string | null {
  const clean = label.trim();
  if (clean.length < 2) return "El nombre debe tener al menos 2 caracteres.";
  if (clean.length > 50) return "El nombre no puede superar 50 caracteres.";
  if (
    categoriesFor(kind).some(
      (category) =>
        category.toLowerCase() === clean.toLowerCase() &&
        category.toLowerCase() !== ignoreLabel?.toLowerCase()
    )
  ) {
    return "Ya existe una categoría con ese nombre.";
  }
  return null;
}

export function facilityCategoryUsage(
  kind: FacilityCategoryKind,
  label: string
): number {
  if (kind === "equipment") {
    return getEquipmentState().filter((item) => item.type === label).length;
  }
  return getFacilitySpaces().filter((space) => space.category === label).length;
}

export function createFacilityCategory(
  kind: FacilityCategoryKind,
  label: string
): { ok: true; label: string } | { ok: false; error: string } {
  const error = validateLabel(kind, label);
  if (error) return { ok: false, error };
  const clean = label.trim();
  const key = keyFor(kind);
  state = { ...state, [key]: [...state[key], clean] };
  persist();
  emit();
  return { ok: true, label: clean };
}

export function updateFacilityCategory(
  kind: FacilityCategoryKind,
  previousLabel: string,
  nextLabel: string
): { ok: true; label: string } | { ok: false; error: string } {
  if (!categoriesFor(kind).includes(previousLabel)) {
    return { ok: false, error: "La categoría no existe." };
  }
  const error = validateLabel(kind, nextLabel, previousLabel);
  if (error) return { ok: false, error };
  const clean = nextLabel.trim();
  const key = keyFor(kind);
  state = {
    ...state,
    [key]: state[key].map((category) =>
      category === previousLabel ? clean : category
    ),
  };
  if (kind === "equipment") {
    updateEquipment((current) =>
      current.map((item) =>
        item.type === previousLabel ? { ...item, type: clean } : item
      )
    );
  } else {
    renameFacilitySpaceCategory(previousLabel, clean);
  }
  persist();
  emit();
  return { ok: true, label: clean };
}

export function deleteFacilityCategory(
  kind: FacilityCategoryKind,
  label: string
): { ok: true } | { ok: false; error: string } {
  if (!categoriesFor(kind).includes(label)) {
    return { ok: false, error: "La categoría no existe." };
  }
  const usage = facilityCategoryUsage(kind, label);
  if (usage > 0) {
    return {
      ok: false,
      error: `No se puede eliminar: hay ${usage} ${usage === 1 ? (kind === "equipment" ? "equipo asociado" : "espacio asociado") : (kind === "equipment" ? "equipos asociados" : "espacios asociados")}.`,
    };
  }
  const key = keyFor(kind);
  state = { ...state, [key]: state[key].filter((category) => category !== label) };
  persist();
  emit();
  return { ok: true };
}
