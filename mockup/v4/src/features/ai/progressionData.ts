/**
 * Registros de entrenamiento y medidas de demostración para el análisis de
 * progresión. No provienen de un backend: se generan de forma determinista
 * para poder probar la funcionalidad mientras no exista persistencia real.
 */

export interface WorkoutSet {
  weight: number;
  reps: number;
  rir?: number;
  rpe?: number;
  rest?: number;
}

export interface WorkoutExercise {
  name: string;
  muscle: string;
  sets: WorkoutSet[];
}

export interface WorkoutLog {
  id: string;
  clientId: string;
  date: string;
  routineName: string;
  exercises: WorkoutExercise[];
}

export interface BodyMeasurement {
  clientId: string;
  date: string;
  weight: number;
  waist?: number;
  leanMass?: number;
}

interface ExercisePlan {
  name: string;
  muscle: string;
  baseWeight: number;
  weeklyIncrement: number;
  baseReps: number;
  repsIncrementEveryWeeks?: number;
  plateauFromWeek?: number;
  sets: number;
  rir: number;
  rest: number;
}

interface SessionPlan {
  name: string;
  exercises: string[];
}

interface ClientProgram {
  clientId: string;
  weightStart: number;
  weightTrend: number;
  waistStart?: number;
  waistTrend?: number;
  leanMassStart?: number;
  leanMassTrend?: number;
  sessions: SessionPlan[];
  exercises: Record<string, ExercisePlan>;
}

const WEEKS = 12;
const SESSION_OFFSETS = [0, 2, 4];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function mondayOf(d: Date): Date {
  const day = (d.getDay() + 6) % 7;
  const out = new Date(d);
  out.setDate(d.getDate() - day);
  out.setHours(12, 0, 0, 0);
  return out;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(d.getDate() + n);
  return out;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function plan(
  name: string,
  muscle: string,
  baseWeight: number,
  weeklyIncrement: number,
  baseReps: number,
  sets: number,
  rir: number,
  rest: number,
  extra: Partial<ExercisePlan> = {}
): ExercisePlan {
  return {
    name,
    muscle,
    baseWeight,
    weeklyIncrement,
    baseReps,
    sets,
    rir,
    rest,
    ...extra,
  };
}

const PROGRAMS: ClientProgram[] = [
  {
    clientId: "c2",
    weightStart: 68,
    weightTrend: -0.3,
    waistStart: 82,
    waistTrend: -0.25,
    leanMassStart: 48,
    leanMassTrend: 0.05,
    sessions: [
      { name: "Full Body A", exercises: ["Sentadilla", "Press banca", "Remo con barra"] },
      { name: "Full Body B", exercises: ["Peso muerto", "Press militar", "Plancha"] },
      { name: "Full Body C", exercises: ["Zancadas", "Jalón al pecho", "Curl bíceps"] },
    ],
    exercises: {
      Sentadilla: plan("Sentadilla", "Pierna", 60, 0, 10, 3, 2, 120, { plateauFromWeek: 0 }),
      "Press banca": plan("Press banca", "Pecho", 35, 1.25, 10, 3, 2, 120),
      "Remo con barra": plan("Remo con barra", "Espalda", 30, 1, 10, 3, 2, 90),
      "Peso muerto": plan("Peso muerto", "Espalda", 50, 1.5, 8, 3, 3, 150),
      "Press militar": plan("Press militar", "Hombro", 20, 0.5, 10, 3, 2, 90),
      Plancha: plan("Plancha", "Core", 0, 0, 30, 3, 2, 60, { repsIncrementEveryWeeks: 4 }),
      Zancadas: plan("Zancadas", "Pierna", 20, 0.5, 12, 3, 2, 90),
      "Jalón al pecho": plan("Jalón al pecho", "Espalda", 30, 1, 12, 3, 2, 90),
      "Curl bíceps": plan("Curl bíceps", "Bíceps", 12, 0.5, 12, 3, 2, 60),
    },
  },
  {
    clientId: "c4",
    weightStart: 61,
    weightTrend: 0,
    waistStart: 70,
    waistTrend: 0,
    leanMassStart: 45,
    leanMassTrend: 0,
    sessions: [
      { name: "HIIT A", exercises: ["Burpees", "Sentadilla", "Press banca"] },
      { name: "HIIT B", exercises: ["Zancadas", "Remo con barra", "Plancha"] },
      { name: "HIIT C", exercises: ["Peso muerto", "Press militar", "Jalón al pecho"] },
    ],
    exercises: {
      Burpees: plan("Burpees", "Cardio", 0, 0, 15, 3, 3, 60, { repsIncrementEveryWeeks: 4 }),
      Sentadilla: plan("Sentadilla", "Pierna", 45, 1, 12, 3, 2, 90),
      "Press banca": plan("Press banca", "Pecho", 25, 0.5, 10, 3, 2, 90),
      Zancadas: plan("Zancadas", "Pierna", 15, 0.5, 12, 3, 2, 75),
      "Remo con barra": plan("Remo con barra", "Espalda", 20, 0.5, 12, 3, 2, 75),
      Plancha: plan("Plancha", "Core", 0, 0, 30, 3, 2, 60, { repsIncrementEveryWeeks: 4 }),
      "Peso muerto": plan("Peso muerto", "Espalda", 40, 1, 8, 3, 3, 120),
      "Press militar": plan("Press militar", "Hombro", 15, 0.5, 10, 3, 2, 75),
      "Jalón al pecho": plan("Jalón al pecho", "Espalda", 25, 0.5, 12, 3, 2, 75),
    },
  },
  {
    clientId: "c5",
    weightStart: 92,
    weightTrend: 0.2,
    waistStart: 95,
    waistTrend: 0,
    leanMassStart: 70,
    leanMassTrend: 0.1,
    sessions: [
      { name: "Empuje", exercises: ["Press banca", "Press militar", "Extensión tríceps"] },
      { name: "Pierna", exercises: ["Sentadilla", "Peso muerto", "Zancadas"] },
      { name: "Tirón", exercises: ["Remo con barra", "Dominadas", "Curl bíceps"] },
    ],
    exercises: {
      "Press banca": plan("Press banca", "Pecho", 80, 0, 8, 4, 2, 150, { plateauFromWeek: 0 }),
      "Press militar": plan("Press militar", "Hombro", 40, 0.5, 8, 1, 2, 120),
      "Extensión tríceps": plan("Extensión tríceps", "Tríceps", 25, 0.5, 10, 3, 2, 60),
      Sentadilla: plan("Sentadilla", "Pierna", 100, 2.5, 8, 4, 2, 180),
      "Peso muerto": plan("Peso muerto", "Espalda", 120, 2.5, 6, 3, 3, 180),
      Zancadas: plan("Zancadas", "Pierna", 30, 1, 10, 3, 2, 90),
      "Remo con barra": plan("Remo con barra", "Espalda", 70, 1.5, 8, 4, 2, 120),
      Dominadas: plan("Dominadas", "Espalda", 0, 0, 6, 3, 2, 120, { repsIncrementEveryWeeks: 4 }),
      "Curl bíceps": plan("Curl bíceps", "Bíceps", 18, 0.5, 10, 3, 2, 60),
    },
  },
  {
    clientId: "c7",
    weightStart: 83,
    weightTrend: 0,
    waistStart: 85,
    waistTrend: 0,
    leanMassStart: 65,
    leanMassTrend: 0,
    sessions: [
      { name: "Cross A", exercises: ["Sentadilla", "Press banca", "Dominadas"] },
      { name: "Cross B", exercises: ["Peso muerto", "Press militar", "Remo con barra"] },
      { name: "Cross C", exercises: ["Zancadas", "Jalón al pecho", "Plancha"] },
    ],
    exercises: {
      Sentadilla: plan("Sentadilla", "Pierna", 90, 2, 8, 3, 2, 150),
      "Press banca": plan("Press banca", "Pecho", 70, 1.5, 8, 3, 2, 120),
      Dominadas: plan("Dominadas", "Espalda", 0, 0, 6, 3, 2, 120, { repsIncrementEveryWeeks: 4 }),
      "Peso muerto": plan("Peso muerto", "Espalda", 110, 2, 6, 3, 3, 180),
      "Press militar": plan("Press militar", "Hombro", 35, 0.5, 8, 3, 2, 90),
      "Remo con barra": plan("Remo con barra", "Espalda", 60, 1.5, 8, 3, 2, 120),
      Zancadas: plan("Zancadas", "Pierna", 25, 1, 10, 3, 2, 90),
      "Jalón al pecho": plan("Jalón al pecho", "Espalda", 55, 1, 10, 3, 2, 90),
      Plancha: plan("Plancha", "Core", 0, 0, 30, 3, 2, 60, { repsIncrementEveryWeeks: 4 }),
    },
  },
  {
    clientId: "c9",
    weightStart: 72,
    weightTrend: 0,
    waistStart: 78,
    waistTrend: 0,
    leanMassStart: 50,
    leanMassTrend: 0,
    sessions: [
      { name: "Salud A", exercises: ["Sentadilla", "Press banca", "Remo con barra"] },
      { name: "Salud B", exercises: ["Peso muerto", "Press militar", "Plancha"] },
      { name: "Salud C", exercises: ["Zancadas", "Jalón al pecho", "Curl bíceps"] },
    ],
    exercises: {
      Sentadilla: plan("Sentadilla", "Pierna", 50, 1, 10, 3, 2, 90),
      "Press banca": plan("Press banca", "Pecho", 40, 0, 8, 3, 2, 90, { plateauFromWeek: 0 }),
      "Remo con barra": plan("Remo con barra", "Espalda", 35, 1, 10, 3, 2, 90),
      "Peso muerto": plan("Peso muerto", "Espalda", 60, 1, 8, 3, 3, 120),
      "Press militar": plan("Press militar", "Hombro", 25, 0.5, 10, 3, 2, 75),
      Plancha: plan("Plancha", "Core", 0, 0, 30, 3, 2, 60, { repsIncrementEveryWeeks: 4 }),
      Zancadas: plan("Zancadas", "Pierna", 20, 0.5, 12, 3, 2, 75),
      "Jalón al pecho": plan("Jalón al pecho", "Espalda", 35, 1, 12, 3, 2, 75),
      "Curl bíceps": plan("Curl bíceps", "Bíceps", 14, 0.5, 12, 3, 2, 60),
    },
  },
  {
    clientId: "c10",
    weightStart: 72,
    weightTrend: 0,
    waistStart: 76,
    waistTrend: 0,
    leanMassStart: 48,
    leanMassTrend: 0,
    sessions: [
      { name: "Salud A", exercises: ["Sentadilla", "Press banca", "Remo con barra"] },
      { name: "Salud B", exercises: ["Peso muerto", "Press militar", "Plancha"] },
      { name: "Salud C", exercises: ["Zancadas", "Jalón al pecho", "Curl bíceps"] },
    ],
    exercises: {
      Sentadilla: plan("Sentadilla", "Pierna", 50, 1, 10, 3, 2, 90),
      "Press banca": plan("Press banca", "Pecho", 35, 1, 10, 3, 2, 90),
      "Remo con barra": plan("Remo con barra", "Espalda", 30, 1, 10, 3, 2, 90),
      "Peso muerto": plan("Peso muerto", "Espalda", 55, 1, 8, 3, 3, 120),
      "Press militar": plan("Press militar", "Hombro", 20, 0.5, 10, 3, 2, 75),
      Plancha: plan("Plancha", "Core", 0, 0, 30, 3, 2, 60, { repsIncrementEveryWeeks: 4 }),
      Zancadas: plan("Zancadas", "Pierna", 20, 0.5, 12, 3, 2, 75),
      "Jalón al pecho": plan("Jalón al pecho", "Espalda", 30, 1, 12, 3, 2, 75),
      "Curl bíceps": plan("Curl bíceps", "Bíceps", 12, 0.5, 12, 3, 2, 60),
    },
  },
];

function buildDemoData(): { logs: WorkoutLog[]; measurements: BodyMeasurement[] } {
  const currentMonday = mondayOf(new Date());
  const firstMonday = addDays(currentMonday, -7 * WEEKS);
  const logs: WorkoutLog[] = [];
  const measurements: BodyMeasurement[] = [];

  for (const program of PROGRAMS) {
    for (let week = 0; week < WEEKS; week++) {
      const weekMonday = addDays(firstMonday, week * 7);

      program.sessions.forEach((session, sessionIndex) => {
        const date = toIso(addDays(weekMonday, SESSION_OFFSETS[sessionIndex] ?? sessionIndex * 2));
        const exercises: WorkoutExercise[] = session.exercises.map((exerciseName) => {
          const exercise = program.exercises[exerciseName];
          const plateau =
            exercise.plateauFromWeek !== undefined && week >= exercise.plateauFromWeek;
          const effectiveWeek = plateau ? exercise.plateauFromWeek! : week;
          const weight = round1(exercise.baseWeight + exercise.weeklyIncrement * effectiveWeek);
          const reps =
            exercise.baseReps +
            (plateau
              ? 0
              : Math.floor(effectiveWeek / (exercise.repsIncrementEveryWeeks ?? 4)));

          return {
            name: exercise.name,
            muscle: exercise.muscle,
            sets: Array.from({ length: exercise.sets }, () => ({
              weight,
              reps,
              rir: exercise.rir,
              rpe: 10 - exercise.rir,
              rest: exercise.rest,
            })),
          };
        });

        logs.push({
          id: `log-${program.clientId}-${week}-${sessionIndex}`,
          clientId: program.clientId,
          date,
          routineName: session.name,
          exercises,
        });
      });

      measurements.push({
        clientId: program.clientId,
        date: toIso(weekMonday),
        weight: round1(program.weightStart + program.weightTrend * week),
        waist:
          program.waistStart !== undefined
            ? round1(program.waistStart + (program.waistTrend ?? 0) * week)
            : undefined,
        leanMass:
          program.leanMassStart !== undefined
            ? round1(program.leanMassStart + (program.leanMassTrend ?? 0) * week)
            : undefined,
      });
    }
  }

  return { logs, measurements };
}

const demo = buildDemoData();

export function getClientTrainingLogs(clientId: string): WorkoutLog[] {
  return demo.logs
    .filter((log) => log.clientId === clientId)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getClientMeasurements(clientId: string): BodyMeasurement[] {
  return demo.measurements
    .filter((measurement) => measurement.clientId === clientId)
    .sort((a, b) => a.date.localeCompare(b.date));
}
