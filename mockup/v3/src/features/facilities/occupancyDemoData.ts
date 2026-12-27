import type { OccupancyRecord } from "./occupancyData";

/**
 * Recuentos de demostración precargados para poder ver el dashboard, Sala y
 * la comparativa mensual de ocupación. Se generan de forma determinista para
 * los últimos 6 meses.
 */
const DEMO_ZONES = ["cardio", "pesas", "pierna", "spinning", "funcional"] as const;
const BASE_BY_ZONE: Record<(typeof DEMO_ZONES)[number], number> = {
  cardio: 12,
  pesas: 18,
  pierna: 9,
  spinning: 22,
  funcional: 18,
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function buildDemoRecords(): OccupancyRecord[] {
  const now = new Date();
  const records: OccupancyRecord[] = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const firstDay = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const year = firstDay.getFullYear();
    const month = firstDay.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const random = seededRandom(year * 137 + month * 31 + 17);
    const monthFactor = 0.84 + (5 - offset) * 0.04 + random() * 0.18;

    const sampleDays = [4, 11, 18, 25]
      .map((day) => Math.min(day, daysInMonth))
      .filter((day) => offset > 0 || day <= now.getDate());
    const days = sampleDays.length > 0 ? sampleDays : [Math.min(now.getDate(), daysInMonth)];

    for (const day of days) {
      for (const time of ["18:00", "19:00"]) {
        const hourFactor = time === "19:00" ? 1.14 : 1;
        const zones: Record<string, number> = {};
        for (const zone of DEMO_ZONES) {
          const variation = 0.85 + random() * 0.3;
          zones[zone] = Math.max(
            1,
            Math.round(BASE_BY_ZONE[zone] * monthFactor * hourFactor * variation)
          );
        }
        records.push({
          id: `demo-occupancy-${year}-${pad(month + 1)}-${pad(day)}-${time.replace(":", "")}`,
          date: `${year}-${pad(month + 1)}-${pad(day)}`,
          time,
          instructorId: "emp11",
          instructorName: "Pablo Ramos",
          zones,
        });
      }
    }
  }

  return records;
}

export const demoOccupancyRecords: OccupancyRecord[] = buildDemoRecords();
