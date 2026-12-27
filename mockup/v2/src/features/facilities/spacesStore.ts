import { useSyncExternalStore } from "react";
import type { FacilitySpace, FacilitySpaceCategory } from "../../types";
import { facilityRooms } from "../../data/employees";
import { FACILITY_DEFINITIONS } from "./facilityConfig";

const STORAGE_KEY = "stadio.facilitySpaces.v1";

function seedSpaces(): FacilitySpace[] {
  const spaces: FacilitySpace[] = facilityRooms.map((room) => ({
    id: room.id,
    name: room.name,
    category: "Sala deportiva",
    capacity: room.capacity,
    location: "Planta principal",
    status: room.status === "Disponible" ? "Disponible" : "No disponible",
    features: [],
  }));

  for (const resource of FACILITY_DEFINITIONS.padel.resources) {
    spaces.push({
      id: resource.id,
      name: resource.name,
      category: "Pista de pádel",
      location: "Zona de pádel",
      status: "Disponible",
      covered: resource.kind === "cubierta",
      features: [resource.kind === "cubierta" ? "Cubierta" : "Exterior"],
    });
  }
  for (const resource of FACILITY_DEFINITIONS.tennis.resources) {
    spaces.push({
      id: resource.id,
      name: resource.name,
      category: "Pista de tenis",
      location: "Zona de tenis",
      status: "Disponible",
      covered: false,
      features: ["Pista exterior"],
    });
  }
  for (const resource of FACILITY_DEFINITIONS.pool.resources) {
    spaces.push({
      id: resource.id,
      name: resource.name,
      category: "Piscina",
      location: "Zona de piscina",
      status: "Disponible",
      features: [resource.kind === "lenta" ? "Ritmo lento" : "Ritmo normal"],
    });
  }
  spaces.push(
    { id: "playground", name: "Parque infantil", category: "Parque infantil", location: "Zona exterior", status: "Disponible" },
    { id: "sauna", name: "Sauna", category: "Sauna", location: "Zona de bienestar", status: "Disponible", features: ["Aforo reducido"] },
    { id: "changing-1", name: "Vestuario 1", category: "Vestuario", location: "Planta baja", status: "Disponible" },
    { id: "changing-2", name: "Vestuario 2", category: "Vestuario", location: "Planta baja", status: "Disponible" },
    { id: "showers", name: "Duchas", category: "Zona común", location: "Planta baja", status: "Disponible" }
  );
  return spaces;
}

function read(): FacilitySpace[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FacilitySpace[]) : null;
  } catch {
    return null;
  }
}

let spaces: FacilitySpace[] = read() ?? seedSpaces();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(spaces));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  listeners.forEach((listener) => listener());
}

if (!read()) persist();

export function useFacilitySpaces(): FacilitySpace[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => spaces,
    () => spaces
  );
}

export function getFacilitySpaces(): FacilitySpace[] {
  return spaces;
}

export function createFacilitySpace(space: FacilitySpace): void {
  spaces = [...spaces, space];
  persist();
  emit();
}

export function updateFacilitySpace(space: FacilitySpace): void {
  spaces = spaces.map((item) => (item.id === space.id ? space : item));
  persist();
  emit();
}

export function updateFacilitySpaceStatus(
  id: string,
  status: FacilitySpace["status"]
): void {
  spaces = spaces.map((item) => (item.id === id ? { ...item, status } : item));
  persist();
  emit();
}

export function getFacilitySpaceCategories(): FacilitySpaceCategory[] {
  return [...new Set(spaces.map((space) => space.category))];
}
