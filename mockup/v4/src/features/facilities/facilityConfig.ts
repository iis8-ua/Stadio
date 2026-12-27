import type { FacilityDefinition, FacilityType } from "../../types";

/**
 * Configuración centralizada de las instalaciones reservables.
 *
 * Los horarios, duraciones, aforos y recursos viven aquí para que la UI y la
 * lógica de disponibilidad no dupliquen reglas. Cuando exista backend, esta
 * configuración podrá venir de Laravel/MySQL sin cambiar los componentes.
 */
export const FACILITY_DEFINITIONS: Record<FacilityType, FacilityDefinition> = {
  padel: {
    id: "padel",
    name: "Pádel",
    description: "Cinco pistas de pádel, dos exteriores y tres cubiertas.",
    openTime: "09:00",
    firstSlotTime: "09:30",
    closeTime: "21:30",
    slotMinutes: 60,
    durationOptions: [
      { minutes: 60, price: 12 },
      { minutes: 90, price: 14 },
    ],
    capacityPerSlot: 1,
    resources: [
      { id: "padel-1", name: "Pádel 1", kind: "exterior" },
      { id: "padel-2", name: "Pádel 2", kind: "exterior" },
      { id: "padel-3", name: "Pádel 3", kind: "cubierta" },
      { id: "padel-4", name: "Pádel 4", kind: "cubierta" },
      { id: "padel-5", name: "Pádel 5", kind: "cubierta" },
    ],
  },
  tennis: {
    id: "tennis",
    name: "Tenis",
    description: "Dos pistas de tenis para reserva por horas.",
    openTime: "09:00",
    firstSlotTime: "09:30",
    closeTime: "21:30",
    slotMinutes: 60,
    price: 10,
    capacityPerSlot: 1,
    resources: [
      { id: "tennis-1", name: "Tenis", kind: "normal" },
      { id: "tennis-2", name: "Tenis azul", kind: "normal" },
    ],
  },
  pool: {
    id: "pool",
    name: "Piscina",
    description: "Seis calles, dos lentas y cuatro normales, con aforo por calle.",
    openTime: "06:30",
    lastSlotTime: "20:00",
    closeTime: "21:00",
    slotMinutes: 60,
    price: 0,
    capacityPerSlot: 6,
    resources: [
      { id: "pool-1", name: "Calle 1", kind: "lenta" },
      { id: "pool-2", name: "Calle 2", kind: "lenta" },
      { id: "pool-3", name: "Calle 3", kind: "normal" },
      { id: "pool-4", name: "Calle 4", kind: "normal" },
      { id: "pool-5", name: "Calle 5", kind: "normal" },
      { id: "pool-6", name: "Calle 6", kind: "normal" },
    ],
  },
  playground: {
    id: "playground",
    name: "Parque infantil",
    description: "Zona infantil con reservas de 30 o 60 minutos.",
    openTime: "17:00",
    closeTime: "19:30",
    slotMinutes: 30,
    durationOptions: [
      { minutes: 30, price: 0 },
      { minutes: 60, price: 0 },
    ],
    capacityPerSlot: 15,
    resources: [{ id: "playground", name: "Parque infantil", kind: "normal" }],
  },
};

export const FACILITY_ORDER: FacilityType[] = ["padel", "tennis", "pool", "playground"];

export function getFacilityDefinition(type: FacilityType): FacilityDefinition {
  return FACILITY_DEFINITIONS[type];
}

export function getFacilityResource(type: FacilityType, resourceId: string) {
  return getFacilityDefinition(type).resources.find((r) => r.id === resourceId);
}

export function getFacilityLabel(type: FacilityType): string {
  return getFacilityDefinition(type).name;
}
