import type { FinishedExercise, FinishedTraining } from "../training/trainingHistory";
import { EXERCISE_REFS } from "../exercises/exerciseRefs";
import { getLocalCatalog } from "../exercises/exerciseApi";

const CATALOG_BY_ID = new Map(getLocalCatalog().map((exercise) => [exercise.id, exercise]));

/** Plantillas de rutina para generar el historial de demostración de un miembro. */
const TEMPLATES: { routine: string; goal: string; exercises: string[] }[] = [
  { routine: "Pecho + Tríceps", goal: "Hipertrofia", exercises: ["Press banca", "Press inclinado", "Aperturas", "Extensión en polea"] },
  { routine: "Espalda + Bíceps", goal: "Hipertrofia", exercises: ["Dominadas", "Remo con barra", "Jalón al pecho", "Curl con barra"] },
  { routine: "Pierna + Core", goal: "Fuerza", exercises: ["Sentadilla", "Prensa", "Peso muerto rumano", "Plancha"] },
  { routine: "Push Pull Legs", goal: "Hipertrofia", exercises: ["Sentadilla", "Press banca", "Remo con barra", "Press militar", "Plancha"] },
];

const TIMES = ["09:00", "10:15", "18:30", "19:00", "19:15"];

// Fecha de referencia de los datos de demostración.
const END = new Date(2026, 7, 26);

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function iso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Historial de entrenamiento (de demostración) de un miembro de la comunidad. */
export function buildCommunityWorkouts(userId: string, count = 8): FinishedTraining[] {
  const rand = mulberry32(hash(userId));
  const out: FinishedTraining[] = [];

  for (let i = 0; i < count; i++) {
    const template = TEMPLATES[i % TEMPLATES.length];
    const date = new Date(END);
    date.setDate(date.getDate() - i * 7);

    const exercises: FinishedExercise[] = template.exercises.map((name) => {
      const ref = EXERCISE_REFS[name] ?? {};
      const catalogExercise = ref.catalogId ? CATALOG_BY_ID.get(ref.catalogId) : undefined;
      const sets = 3 + Math.floor(rand() * 2);
      const weight = 30 + Math.floor(rand() * 60);
      return { name, sets, reps: "10", weight, bodyPart: ref.bodyPart, image: catalogExercise?.gif };
    });

    const volume = exercises.reduce((acc, e) => acc + e.sets * (Number.parseInt(e.reps, 10) || 0) * e.weight, 0);
    const duration = 50 + Math.floor(rand() * 6) * 5;

    out.push({
      id: `cw-${userId}-${i}`,
      routine: template.routine,
      goal: template.goal,
      date: iso(date),
      time: TIMES[Math.floor(rand() * TIMES.length)],
      duration,
      volume,
      calories: Math.round(duration * 8.5),
      exercises,
    });
  }

  return out.sort((a, b) => b.date.localeCompare(a.date));
}
