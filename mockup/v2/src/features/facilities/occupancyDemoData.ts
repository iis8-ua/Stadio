import type { OccupancyRecord } from "./occupancyData";

/**
 * Recuentos de demostración precargados para poder ver el dashboard, Sala y
 * el análisis de ocupación con datos. No son datos reales ni se persisten en
 * backend. Los recuentos que registre el instructor se mantienen solo durante
 * la sesión actual.
 */
export const demoOccupancyRecords: OccupancyRecord[] = [
  {
    id: "demo-occupancy-1",
    date: "2026-10-20",
    time: "18:00",
    instructorId: "emp11",
    instructorName: "Pablo Ramos",
    zones: { cardio: 10, pesas: 15, pierna: 8, spinning: 18, funcional: 16 },
  },
  {
    id: "demo-occupancy-2",
    date: "2026-10-20",
    time: "19:00",
    instructorId: "emp11",
    instructorName: "Pablo Ramos",
    zones: { cardio: 12, pesas: 18, pierna: 9, spinning: 20, funcional: 19 },
  },
  {
    id: "demo-occupancy-3",
    date: "2026-10-21",
    time: "18:00",
    instructorId: "emp11",
    instructorName: "Pablo Ramos",
    zones: { cardio: 11, pesas: 16, pierna: 8, spinning: 19, funcional: 17 },
  },
  {
    id: "demo-occupancy-4",
    date: "2026-10-26",
    time: "18:00",
    instructorId: "emp11",
    instructorName: "Pablo Ramos",
    zones: { cardio: 12, pesas: 18, pierna: 10, spinning: 24, funcional: 20 },
  },
  {
    id: "demo-occupancy-5",
    date: "2026-10-26",
    time: "19:00",
    instructorId: "emp11",
    instructorName: "Pablo Ramos",
    zones: { cardio: 15, pesas: 22, pierna: 12, spinning: 26, funcional: 25 },
  },
  {
    id: "demo-occupancy-6",
    date: "2026-11-01",
    time: "18:00",
    instructorId: "emp11",
    instructorName: "Pablo Ramos",
    zones: { cardio: 9, pesas: 16, pierna: 8, spinning: 22, funcional: 18 },
  },
];
