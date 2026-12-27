import {
  getAllFinishedTrainings,
  type FinishedExercise,
  type FinishedTraining,
} from "../training/trainingHistory";
import type { ClientProfileData } from "../profile/clientProfile";
import { getScheduleForClient } from "../routines/routineAssignments";
import type { RoutineAssignment } from "../../types";
import type { Measurement } from "../measurements/measurements";
import { currentClient } from "../../data/users";

/** Rangos iniciales configurables. */
const MIN_SESSIONS = 3;
const MIN_WEEKS = 2;
const STAGNATION_SESSIONS = 4;
const STAGNATION_WEEKS = 3;
const WEIGHT_EPS_KG = 0.1;
const VOLUME_EPS_PCT = 1;

const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const DEMO_MUSCLE_OF: Record<string, string> = {
  "Press banca": "Pecho",
  "Press inclinado": "Pecho",
  Aperturas: "Pecho",
  "Extensión en polea": "Tríceps",
  Dominadas: "Espalda",
  "Remo con barra": "Espalda",
  "Jalón al pecho": "Espalda",
  "Curl con barra": "Bíceps",
  Sentadilla: "Pierna",
  Prensa: "Pierna",
  "Peso muerto rumano": "Pierna",
  "Press militar": "Hombro",
  Plancha: "Core",
  "Elevación de piernas": "Core",
};

const PUSH_MUSCLES = ["Pecho", "Tríceps", "Hombro"];
const PULL_MUSCLES = ["Espalda", "Bíceps"];

export type ProgressionMetric = "weight" | "reps" | "volume" | "estimated1RM";
export type ProgressionStatus =
  | "progress"
  | "limited"
  | "stable"
  | "stagnation"
  | "insufficient";

export interface TrainingPoint {
  date: string;
  label: string;
  routine: string;
  weight: number;
  reps: number;
  sets: number;
  volume: number;
  estimated1RM: number | null;
  timeBased: boolean;
}

export interface MetricChange {
  first: number | null;
  last: number | null;
  previous: number | null;
  delta: number | null;
  deltaPct: number | null;
  recordCount: number;
}

export interface ExerciseProgression {
  name: string;
  bodyPart: string | null;
  routine: string | null;
  points: TrainingPoint[];
  sessions: number;
  weeks: number;
  metrics: Record<ProgressionMetric, MetricChange>;
  status: ProgressionStatus;
  statusLabel: string;
  statusDescription: string;
  suggestedLoad: number | null;
  recommendation: string;
  dataNote: string | null;
}

export interface MuscleStat {
  muscle: string;
  sets: number;
  sharePct: number;
  sessions: number;
  weeks: number;
}

export interface MuscleBalanceAnalysis {
  hasData: boolean;
  entries: MuscleStat[];
  totalSets: number;
  unclassifiedSets: number;
  pushSets: number;
  pullSets: number;
  ratio: number | null;
  highest: MuscleStat | null;
  lowest: MuscleStat | null;
  finding: string;
  goalNote: string;
  limitation: string | null;
}

export interface WeeklyAdherence {
  key: string;
  label: string;
  planned: number;
  completed: number;
  pct: number | null;
}

export interface WeekdayAdherence {
  label: string;
  planned: number;
  completed: number;
  upcoming: number;
}

export interface PlanningAnalysis {
  hasData: boolean;
  periodLabel: string;
  plannedTotal: number;
  duePlanned: number;
  completedDue: number;
  adherencePct: number | null;
  upcoming: number;
  plannedPerWeek: number | null;
  completedPerWeek: number | null;
  targetFrequency: number;
  weekly: WeeklyAdherence[];
  weekdays: WeekdayAdherence[];
  upcomingSessions: { date: string; routine: string }[];
  tips: string[];
}

export interface WeeklyLoad {
  key: string;
  label: string;
  sessions: number;
  volume: number;
  avgDuration: number;
}

export interface RecoveryLoadAnalysis {
  hasData: boolean;
  sessions: number;
  avgSessionsPerWeek: number;
  avgDuration: number;
  avgVolumePerSession: number;
  totalVolume: number;
  averageRestDays: number | null;
  minRestDays: number | null;
  weekly: WeeklyLoad[];
  findings: string[];
  interpretation: string;
  missing: string[];
  tips: string[];
}

export interface BodyEvolutionPoint {
  date: string;
  label: string;
  weight: number;
  waist: number | null;
  leanMass: number | null;
  chest: number | null;
  abdomen: number | null;
  hips: number | null;
}

export interface BodyEvolutionAnalysis {
  hasData: boolean;
  points: BodyEvolutionPoint[];
  first: BodyEvolutionPoint | null;
  last: BodyEvolutionPoint | null;
  weightChange: number | null;
  weightChangePct: number | null;
  waistChange: number | null;
  leanMassChange: number | null;
  latestWaist: number | null;
  latestLeanMass: number | null;
  latestChest: number | null;
  latestAbdomen: number | null;
  latestHips: number | null;
  currentWeight: number;
  targetWeight: number;
  periodLabel: string;
  goalNote: string;
  message: string;
}

export interface GoalAlignmentAnalysis {
  hasData: boolean;
  goal: string;
  totalSessions: number;
  goalDistribution: { goal: string; count: number }[];
  compatibleSessions: number;
  compatiblePct: number | null;
  currentWeight: number;
  targetWeight: number;
  verdict: string;
  recommendation: string;
  weightNote: string;
}

export interface SummaryInsight {
  title: string;
  description: string;
  evidence: string[];
  tone: "positive" | "warning" | "neutral";
}

export interface ClientSummary {
  greatestProgress: SummaryInsight;
  opportunity: SummaryInsight;
  nextStep: SummaryInsight;
}

export interface NextSessionRecommendation {
  hasNext: boolean;
  date: string | null;
  routine: string | null;
  focusExercise: string | null;
  suggestion: string;
  evidence: string[];
  linkLabel: string;
  to: string;
}

export interface ClientAnalysis {
  period: {
    from: string;
    to: string;
    weeks: number;
    label: string;
    latestWorkoutDate: string | null;
    hasData: boolean;
  };
  progressions: ExerciseProgression[];
  muscle: MuscleBalanceAnalysis;
  planning: PlanningAnalysis;
  recovery: RecoveryLoadAnalysis;
  body: BodyEvolutionAnalysis;
  goal: GoalAlignmentAnalysis;
  summary: ClientSummary;
  nextSession: NextSessionRecommendation;
  habits: { personalized: string[]; general: string[] };
}

export interface ReportRange {
  from: string;
  to: string;
  label: string;
  days: number;
}

export interface ReportComparison {
  periodA: ReportRange;
  periodB: ReportRange;
  rows: {
    label: string;
    a: string;
    b: string;
    diff: number | null;
    variationPct: number | null;
    unit: string;
  }[];
  sessionsA: number;
  sessionsB: number;
  notes: string[];
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
}

function mondayOf(date: Date): Date {
  const out = new Date(date);
  const offset = (out.getDay() + 6) % 7;
  out.setDate(out.getDate() - offset);
  out.setHours(12, 0, 0, 0);
  return out;
}

function addDays(date: Date, days: number): Date {
  const out = new Date(date);
  out.setDate(out.getDate() + days);
  return out;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function shortDate(date: Date): string {
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function workoutDate(workout: FinishedTraining): Date {
  return parseIso(workout.date) ?? new Date();
}

function latestWorkoutDate(workouts: FinishedTraining[]): Date | null {
  if (workouts.length === 0) return null;
  return workoutDate(workouts[workouts.length - 1]);
}

function filterWorkouts(
  workouts: FinishedTraining[],
  from: string,
  to: string
): FinishedTraining[] {
  return workouts.filter((workout) => workout.date >= from && workout.date <= to);
}

function exercisePoint(
  workout: FinishedTraining,
  exercise: FinishedExercise
): TrainingPoint {
  const timeBased = /s$/i.test(exercise.reps.trim());
  const parsedReps = Number.parseInt(exercise.reps, 10);
  const reps = timeBased || !Number.isFinite(parsedReps) ? 0 : parsedReps;
  const weight = exercise.weight > 0 ? exercise.weight : 0;
  const volume = weight * reps * exercise.sets;
  return {
    date: workout.date,
    label: shortDate(workoutDate(workout)),
    routine: workout.routine,
    weight,
    reps,
    sets: exercise.sets,
    volume,
    estimated1RM:
      weight > 0 && reps > 0 ? round1(weight * (1 + reps / 30)) : null,
    timeBased,
  };
}

function metricValues(
  points: TrainingPoint[],
  metric: ProgressionMetric
): number[] {
  return points
    .map((point) => point[metric])
    .filter(
      (value): value is number =>
        typeof value === "number" && value > 0
    );
}

export function percentageChange(
  first: number | null,
  last: number | null
): number | null {
  if (first === null || last === null || first <= 0) return null;
  return ((last - first) / first) * 100;
}

function changeOf(values: number[]): MetricChange {
  if (values.length === 0) {
    return {
      first: null,
      last: null,
      previous: null,
      delta: null,
      deltaPct: null,
      recordCount: 0,
    };
  }
  const first = values[0];
  const last = values[values.length - 1];
  const previous = values.length > 1 ? values[values.length - 2] : null;
  const delta = last - first;
  return {
    first,
    last,
    previous,
    delta,
    deltaPct: percentageChange(first, last),
    recordCount: values.length,
  };
}

function metricChange(
  points: TrainingPoint[],
  metric: ProgressionMetric
): MetricChange {
  return changeOf(metricValues(points, metric));
}

export function classifyProgression(
  sessions: number,
  weeks: number,
  metrics: Record<ProgressionMetric, MetricChange>
): ProgressionStatus {
  const comparable = Object.values(metrics).filter(
    (metric) => metric.recordCount > 0
  );
  if (comparable.length === 0 || sessions < MIN_SESSIONS || weeks < MIN_WEEKS) {
    return "insufficient";
  }

  // El 1RM estimado es una métrica derivada de carga y repeticiones: se muestra
  // como apoyo, pero no se cuenta dos veces al clasificar la progresión.
  const improved = [
    (metrics.weight.delta ?? 0) > WEIGHT_EPS_KG,
    (metrics.reps.delta ?? 0) > 0,
    (metrics.volume.deltaPct ?? 0) > VOLUME_EPS_PCT,
  ].filter(Boolean).length;

  if (improved >= 2) return "progress";
  if (improved === 1) return "limited";
  if (sessions >= STAGNATION_SESSIONS && weeks >= STAGNATION_WEEKS) {
    return "stagnation";
  }
  return "stable";
}

const STATUS_LABELS: Record<ProgressionStatus, string> = {
  progress: "Progreso",
  limited: "Progreso limitado",
  stable: "Rendimiento estable",
  stagnation: "Posible estancamiento",
  insufficient: "Datos insuficientes",
};

function describeMetric(metric: MetricChange, unit: string, label: string): string | null {
  if (metric.first === null || metric.last === null) return null;
  const change = metric.deltaPct;
  return `${label}: ${round1(metric.first).toLocaleString("es-ES")}${unit} → ${round1(
    metric.last
  ).toLocaleString("es-ES")}${unit}${
    change === null ? "" : ` (${change > 0 ? "+" : ""}${change.toFixed(1)}%)`
  }`;
}

function statusDescription(
  status: ProgressionStatus,
  sessions: number,
  weeks: number,
  metrics: Record<ProgressionMetric, MetricChange>
): string {
  if (status === "insufficient") {
    const comparable = Object.values(metrics).filter(
      (metric) => metric.recordCount > 0
    ).length;
    return comparable === 0
      ? "No hay métricas comparables de carga, repeticiones o volumen."
      : `Solo hay ${sessions} ${sessions === 1 ? "sesión" : "sesiones"} en ${weeks} ${
          weeks === 1 ? "semana" : "semanas"
        }; se necesitan al menos ${MIN_SESSIONS} sesiones en ${MIN_WEEKS} semanas.`;
  }

  const parts = [
    describeMetric(metrics.weight, " kg", "Carga"),
    describeMetric(metrics.reps, "", "Repeticiones"),
    describeMetric(metrics.volume, " kg", "Volumen"),
    describeMetric(metrics.estimated1RM, " kg", "1RM estimado"),
  ].filter((value): value is string => value !== null);

  if (status === "stagnation") {
    return `En ${sessions} sesiones y ${weeks} semanas no se detecta una mejora clara. ${parts.join(
      " · "
    )}`;
  }
  if (status === "stable") {
    return `Las métricas comparables se mantienen. ${parts.join(" · ")}`;
  }
  return parts.join(" · ");
}

function analyzeExercise(
  name: string,
  bodyPart: string | null,
  routine: string | null,
  points: TrainingPoint[]
): ExerciseProgression {
  const weeks = new Set(
    points.map((point) => toIso(mondayOf(parseIso(point.date) ?? new Date())))
  ).size;
  const metrics: Record<ProgressionMetric, MetricChange> = {
    weight: metricChange(points, "weight"),
    reps: metricChange(points, "reps"),
    volume: metricChange(points, "volume"),
    estimated1RM: metricChange(points, "estimated1RM"),
  };
  const status = classifyProgression(points.length, weeks, metrics);
  const lastWeight = metrics.weight.last;
  const timeBased = points.some((point) => point.timeBased);

  let suggestedLoad: number | null = null;
  let recommendation = "";
  let dataNote: string | null = null;

  if (status === "insufficient") {
    dataNote = timeBased
      ? "Ejercicio medido por tiempo; no se compara con repeticiones."
      : "Faltan registros comparables para proponer una progresión fiable.";
    recommendation = timeBased
      ? "Registra más sesiones y valora la progresión por tiempo o repeticiones."
      : `Registra al menos ${MIN_SESSIONS} sesiones comparables antes de cambiar la carga.`;
  } else if (lastWeight === null || lastWeight <= 0) {
    dataNote = "No hay carga externa registrada.";
    recommendation =
      "Progresa en repeticiones o series; no hay una carga externa sobre la que calcular un incremento.";
  } else if (status === "progress" || status === "limited") {
    const increment = Math.max(0.5, Math.round(lastWeight * 0.025 * 2) / 2);
    suggestedLoad = round1(lastWeight + increment);
    recommendation = `Prueba ${suggestedLoad.toLocaleString(
      "es-ES"
    )} kg cuando completes las repeticiones previstas con técnica y esfuerzo controlado. Si no llegas, mantén ${lastWeight.toLocaleString(
      "es-ES"
    )} kg.`;
  } else if (status === "stagnation") {
    suggestedLoad = lastWeight;
    recommendation = `Mantén ${lastWeight.toLocaleString(
      "es-ES"
    )} kg y revisa técnica, descanso y RIR antes de cambiar la carga. No se propone bajar sin una causa registrada.`;
  } else {
    suggestedLoad = lastWeight;
    recommendation = `Mantén ${lastWeight.toLocaleString(
      "es-ES"
    )} kg y busca una repetición más antes de subir.`;
  }

  return {
    name,
    bodyPart,
    routine,
    points,
    sessions: points.length,
    weeks,
    metrics,
    status,
    statusLabel: STATUS_LABELS[status],
    statusDescription: statusDescription(status, points.length, weeks, metrics),
    suggestedLoad,
    recommendation,
    dataNote,
  };
}

export function getAnalysisPeriod(
  workouts: FinishedTraining[],
  periodWeeks: number,
  now: Date = new Date()
): ClientAnalysis["period"] {
  const latest = latestWorkoutDate(workouts);
  const end = latest ?? new Date(now);
  const start = addDays(end, -(periodWeeks * 7 - 1));
  return {
    from: toIso(start),
    to: toIso(end),
    weeks: periodWeeks,
    label: `${formatDate(start)} – ${formatDate(end)}`,
    latestWorkoutDate: latest ? toIso(latest) : null,
    hasData: workouts.length > 0,
  };
}

function getExerciseProgressions(
  workouts: FinishedTraining[]
): ExerciseProgression[] {
  const map = new Map<
    string,
    { bodyPart: string | null; points: TrainingPoint[] }
  >();

  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      const entry = map.get(exercise.name) ?? {
        bodyPart: exercise.bodyPart ?? DEMO_MUSCLE_OF[exercise.name] ?? null,
        points: [],
      };
      entry.points.push(exercisePoint(workout, exercise));
      map.set(exercise.name, entry);
    }
  }

  return [...map.entries()]
    .map(([name, entry]) => {
      const sorted = [...entry.points].sort((a, b) => a.date.localeCompare(b.date));
      const latestRoutine = sorted[sorted.length - 1]?.routine ?? null;
      const comparable = latestRoutine
        ? sorted.filter((point) => point.routine === latestRoutine)
        : sorted;
      return analyzeExercise(name, entry.bodyPart, latestRoutine, comparable);
    })
    .sort(
      (a, b) =>
        b.sessions - a.sessions || a.name.localeCompare(b.name, "es")
    );
}

function getMuscleBalance(
  workouts: FinishedTraining[],
  profile: ClientProfileData
): MuscleBalanceAnalysis {
  const map = new Map<
    string,
    { sets: number; dates: Set<string>; weeks: Set<string> }
  >();
  let unclassifiedSets = 0;

  for (const workout of workouts) {
    for (const exercise of workout.exercises) {
      const muscle = exercise.bodyPart ?? DEMO_MUSCLE_OF[exercise.name];
      if (!muscle) {
        unclassifiedSets += exercise.sets;
        continue;
      }
      const entry = map.get(muscle) ?? {
        sets: 0,
        dates: new Set<string>(),
        weeks: new Set<string>(),
      };
      entry.sets += exercise.sets;
      entry.dates.add(workout.date);
      entry.weeks.add(
        toIso(mondayOf(workoutDate(workout)))
      );
      map.set(muscle, entry);
    }
  }

  const totalSets = [...map.values()].reduce(
    (total, entry) => total + entry.sets,
    0
  );
  const entries: MuscleStat[] = [...map.entries()]
    .map(([muscle, entry]) => ({
      muscle,
      sets: entry.sets,
      sharePct: totalSets > 0 ? Math.round((entry.sets / totalSets) * 100) : 0,
      sessions: entry.dates.size,
      weeks: entry.weeks.size,
    }))
    .sort((a, b) => b.sets - a.sets);

  const highest = entries[0] ?? null;
  const lowest = entries.length > 1 ? entries[entries.length - 1] : null;
  const pushSets = entries
    .filter((entry) => PUSH_MUSCLES.includes(entry.muscle))
    .reduce((total, entry) => total + entry.sets, 0);
  const pullSets = entries
    .filter((entry) => PULL_MUSCLES.includes(entry.muscle))
    .reduce((total, entry) => total + entry.sets, 0);
  const ratio = pullSets > 0 ? round1(pushSets / pullSets) : null;

  const finding =
    totalSets === 0
      ? "No hay series registradas en el periodo."
      : highest && lowest
        ? `${highest.muscle} concentra ${highest.sharePct}% de las series registradas; ${lowest.muscle} es el grupo con menor volumen relativo (${lowest.sharePct}%).`
        : `${highest?.muscle ?? "El grupo principal"} concentra el trabajo registrado.`;

  return {
    hasData: totalSets > 0,
    entries,
    totalSets,
    unclassifiedSets,
    pushSets,
    pullSets,
    ratio,
    highest,
    lowest,
    finding,
    goalNote: `Interpretación orientativa para tu objetivo de ${profile.goal}: la distribución no se considera un déficit por sí sola. Revisa si encaja con tu rutina y la planificación.`,
    limitation:
      "Los ejercicios se asignan a su grupo muscular principal. No se reparte el volumen indirecto entre músculos secundarios.",
  };
}

function getPlanningAnalysis(
  profile: ClientProfileData,
  now: Date = new Date()
): PlanningAnalysis {
  const assignments: RoutineAssignment[] = getScheduleForClient(currentClient.id);
  const today = toIso(now);
  const due = assignments.filter((assignment) => assignment.date <= today);
  const upcoming = assignments.filter((assignment) => assignment.date > today);
  const completedDue = due.filter((assignment) => assignment.completed).length;
  const adherencePct =
    due.length > 0 ? Math.round((completedDue / due.length) * 100) : null;
  const dueWeeks = new Map<string, RoutineAssignment[]>();
  for (const assignment of due) {
    const key = toIso(mondayOf(parseIso(assignment.date) ?? now));
    const list = dueWeeks.get(key) ?? [];
    list.push(assignment);
    dueWeeks.set(key, list);
  }
  const weekly: WeeklyAdherence[] = [...dueWeeks.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => {
      const completed = list.filter((assignment) => assignment.completed).length;
      return {
        key,
        label: shortDate(parseIso(key) ?? now),
        planned: list.length,
        completed,
        pct: list.length > 0 ? Math.round((completed / list.length) * 100) : null,
      };
    });

  const weekdays: WeekdayAdherence[] = WEEKDAYS.map((label, index) => {
    const planned = assignments.filter((assignment) => {
      const date = parseIso(assignment.date);
      return date ? (date.getDay() + 6) % 7 === index : false;
    });
    return {
      label,
      planned: planned.length,
      completed: planned.filter((assignment) => assignment.completed).length,
      upcoming: upcoming.filter((assignment) => {
        const date = parseIso(assignment.date);
        return date ? (date.getDay() + 6) % 7 === index : false;
      }).length,
    };
  });

  const targetFrequency =
    Number.parseInt(profile.frequency, 10) > 0
      ? Number.parseInt(profile.frequency, 10)
      : 0;
  const plannedPerWeek = dueWeeks.size > 0 ? due.length / dueWeeks.size : null;
  const completedPerWeek =
    dueWeeks.size > 0 ? completedDue / dueWeeks.size : null;
  const periodLabel =
    due.length > 0
      ? `${formatDate(parseIso(due[0].date) ?? now)} – ${formatDate(now)}`
      : "Sin sesiones vencidas";

  const tips: string[] = [];
  if (assignments.length === 0) {
    tips.push(
      "No hay planificación registrada. Pide a tu entrenador que asigne las sesiones de la semana."
    );
  } else {
    if (adherencePct !== null && adherencePct < 100) {
      tips.push(
        `Tienes ${due.length - completedDue} ${
          due.length - completedDue === 1 ? "sesión vencida" : "sesiones vencidas"
        } sin completar en el periodo.`
      );
    }
    if (plannedPerWeek !== null && targetFrequency > 0 && plannedPerWeek < targetFrequency) {
      tips.push(
        `La planificación disponible es de ${plannedPerWeek.toFixed(
          1
        )} sesiones/semana; tu objetivo es ${targetFrequency}.`
      );
    }
    if (upcoming.length > 0) {
      tips.push(
        `${upcoming.length} ${
          upcoming.length === 1 ? "sesión próxima" : "sesiones próximas"
        } en el calendario.`
      );
    }
    if (adherencePct === 100 && upcoming.length > 0) {
      tips.push("Mantén el ritmo y prepara la siguiente sesión planificada.");
    }
  }

  return {
    hasData: assignments.length > 0,
    periodLabel,
    plannedTotal: assignments.length,
    duePlanned: due.length,
    completedDue,
    adherencePct,
    upcoming: upcoming.length,
    plannedPerWeek,
    completedPerWeek,
    targetFrequency,
    weekly,
    weekdays,
    upcomingSessions: upcoming.map((assignment) => ({
      date: assignment.date,
      routine: assignment.routineName,
    })),
    tips,
  };
}

function getRecoveryLoad(
  workouts: FinishedTraining[],
  profile: ClientProfileData,
  periodWeeks: number
): RecoveryLoadAnalysis {
  const sessions = workouts.length;
  if (sessions === 0) {
    return {
      hasData: false,
      sessions: 0,
      avgSessionsPerWeek: 0,
      avgDuration: 0,
      avgVolumePerSession: 0,
      totalVolume: 0,
      averageRestDays: null,
      minRestDays: null,
      weekly: [],
      findings: ["No hay entrenamientos registrados en el periodo."],
      interpretation:
        "No se puede valorar la carga de entrenamiento sin sesiones registradas.",
      missing: ["RPE/RIR", "Descanso entre series", "Sueño", "Fatiga percibida"],
      tips: ["Registra tus entrenamientos para poder analizar la carga."],
    };
  }

  const totalVolume = sum(workouts.map((workout) => workout.volume));
  const avgDuration = Math.round(sum(workouts.map((workout) => workout.duration)) / sessions);
  const avgVolumePerSession = Math.round(totalVolume / sessions);
  const avgSessionsPerWeek = sessions / periodWeeks;
  const weekMap = new Map<string, FinishedTraining[]>();
  for (const workout of workouts) {
    const key = toIso(mondayOf(workoutDate(workout)));
    const list = weekMap.get(key) ?? [];
    list.push(workout);
    weekMap.set(key, list);
  }
  const weekly: WeeklyLoad[] = [...weekMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, list]) => ({
      key,
      label: shortDate(parseIso(key) ?? new Date()),
      sessions: list.length,
      volume: sum(list.map((workout) => workout.volume)),
      avgDuration: Math.round(
        sum(list.map((workout) => workout.duration)) / list.length
      ),
    }));

  const uniqueDates = [...new Set(workouts.map((workout) => workout.date))].sort();
  const gaps: number[] = [];
  for (let index = 1; index < uniqueDates.length; index += 1) {
    const previous = parseIso(uniqueDates[index - 1]);
    const current = parseIso(uniqueDates[index]);
    if (previous && current) {
      gaps.push(
        Math.round((current.getTime() - previous.getTime()) / 86_400_000)
      );
    }
  }
  const averageRestDays = average(gaps);
  const minRestDays = gaps.length > 0 ? Math.min(...gaps) : null;

  const targetFrequency =
    Number.parseInt(profile.frequency, 10) > 0
      ? Number.parseInt(profile.frequency, 10)
      : 0;
  const findings = [
    `${sessions} sesiones en ${periodWeeks} semanas (${avgSessionsPerWeek.toFixed(
      1
    )}/semana), con ${avgDuration} min y ${avgVolumePerSession.toLocaleString(
      "es-ES"
    )} kg por sesión.`,
    averageRestDays === null
      ? "No hay suficientes sesiones para medir el descanso entre entrenamientos."
      : `Descanso medio entre sesiones: ${averageRestDays.toFixed(
          1
        )} días; mínimo ${minRestDays} ${
          minRestDays === 1 ? "día" : "días"
        }.`,
    "No hay RPE/RIR, descanso entre series, sueño o fatiga registrados en el historial actual.",
  ];

  const tips: string[] = [
    "Registra RPE/RIR y descanso entre series para interpretar mejor la carga interna.",
  ];
  if (targetFrequency > 0 && avgSessionsPerWeek > targetFrequency) {
    tips.push(
      `Tu frecuencia registrada (${avgSessionsPerWeek.toFixed(
        1
      )}/semana) supera la planificada (${targetFrequency}/semana). Revisa fatiga y calidad de las sesiones.`
    );
  } else if (targetFrequency > 0 && avgSessionsPerWeek < targetFrequency) {
    tips.push(
      `Tu frecuencia registrada (${avgSessionsPerWeek.toFixed(
        1
      )}/semana) está por debajo de la planificada (${targetFrequency}/semana).`
    );
  }
  if (minRestDays !== null && minRestDays <= 1) {
    tips.push(
      "Hay sesiones en días consecutivos. Controla la fatiga y evita acumular demasiado volumen en los mismos grupos."
    );
  }
  tips.push(
    "Si quieres valorar la recuperación, registra sueño y fatiga; sin esos datos no se puede diagnosticar sobreentrenamiento."
  );

  return {
    hasData: true,
    sessions,
    avgSessionsPerWeek,
    avgDuration,
    avgVolumePerSession,
    totalVolume,
    averageRestDays,
    minRestDays,
    weekly,
    findings,
    interpretation:
      "Estos datos describen la carga realizada. No permiten diagnosticar sobreentrenamiento por sí solos; faltan esfuerzo percibido, sueño y fatiga.",
    missing: ["RPE/RIR", "Descanso entre series", "Sueño", "Fatiga percibida"],
    tips,
  };
}

function getBodyEvolution(
  measurements: Measurement[],
  profile: ClientProfileData,
  periodWeeks: number
): BodyEvolutionAnalysis {
  const sorted = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  const end = latest ? parseIso(latest.date) ?? new Date() : new Date();
  const start = addDays(end, -(periodWeeks * 7 - 1));
  const from = toIso(start);
  const to = toIso(end);
  const points: BodyEvolutionPoint[] = sorted
    .filter((measurement) => measurement.date >= from && measurement.date <= to)
    .map((measurement) => ({
      date: measurement.date,
      label: shortDate(parseIso(measurement.date) ?? end),
      weight: measurement.weight,
      waist: measurement.waist ?? null,
      leanMass: measurement.leanMass ?? null,
      chest: measurement.chest ?? null,
      abdomen: measurement.abdomen ?? null,
      hips: measurement.hips ?? null,
    }));
  const first = points[0] ?? null;
  const last = points[points.length - 1] ?? null;
  const hasData = points.length >= 2;

  if (!hasData) {
    return {
      hasData: false,
      points,
      first,
      last,
      weightChange: null,
      weightChangePct: null,
      waistChange: null,
      leanMassChange: null,
      latestWaist: null,
      latestLeanMass: null,
      latestChest: null,
      latestAbdomen: null,
      latestHips: null,
      currentWeight: profile.weight,
      targetWeight: profile.targetWeight,
      periodLabel: `${formatDate(start)} – ${formatDate(end)}`,
      goalNote:
        "El peso no es un indicador universal de progreso. Su interpretación depende de tu objetivo.",
      message:
        "No hay suficientes registros de peso o medidas en el periodo. Puedes registrarlos en Perfil → Medidas.",
    };
  }

  const weightChange = round1((last?.weight ?? 0) - (first?.weight ?? 0));
  const weightChangePct =
    first && first.weight > 0 ? round1((weightChange / first.weight) * 100) : null;
  const waistValues = points
    .map((point) => point.waist)
    .filter((value): value is number => value !== null);
  const leanMassValues = points
    .map((point) => point.leanMass)
    .filter((value): value is number => value !== null);
  const waistChange =
    waistValues.length > 1
      ? round1(waistValues[waistValues.length - 1] - waistValues[0])
      : null;
  const leanMassChange =
    leanMassValues.length > 1
      ? round1(leanMassValues[leanMassValues.length - 1] - leanMassValues[0])
      : null;
  const latestWaist =
    [...points].reverse().find((point) => point.waist !== null)?.waist ?? null;
  const latestLeanMass =
    [...points].reverse().find((point) => point.leanMass !== null)?.leanMass ?? null;
  const latestChest =
    [...points].reverse().find((point) => point.chest !== null)?.chest ?? null;
  const latestAbdomen =
    [...points].reverse().find((point) => point.abdomen !== null)?.abdomen ?? null;
  const latestHips =
    [...points].reverse().find((point) => point.hips !== null)?.hips ?? null;

  let goalNote = "El peso no es un indicador universal de progreso.";
  if (profile.goal === "Pérdida de grasa") {
    goalNote =
      weightChange < 0
        ? "La tendencia de peso es descendente. Compárala con la fuerza y el volumen para valorar si el cambio es compatible con tu objetivo."
        : "El peso no ha descendido en el periodo. No implica falta de progreso: revisa fuerza, volumen y medidas.";
  } else if (profile.goal === "Hipertrofia" || profile.goal === "Fuerza") {
    goalNote =
      "En objetivos de hipertrofia o fuerza, el peso corporal no es el indicador principal. Prioriza cargas, repeticiones y volumen.";
  } else if (profile.goal === "Salud general") {
    goalNote =
      "La evolución del peso es solo un dato de contexto; no define por sí sola el éxito del entrenamiento.";
  }

  return {
    hasData: true,
    points,
    first,
    last,
    weightChange,
    weightChangePct,
    waistChange,
    leanMassChange,
    latestWaist,
    latestLeanMass,
    latestChest,
    latestAbdomen,
    latestHips,
    currentWeight: last?.weight ?? profile.weight,
    targetWeight: profile.targetWeight,
    periodLabel: `${formatDate(start)} – ${formatDate(end)}`,
    goalNote,
    message: `${points.length} registros de medidas en el periodo.`,
  };
}

function getGoalAlignment(
  workouts: FinishedTraining[],
  profile: ClientProfileData
): GoalAlignmentAnalysis {
  const goalDistribution = [...new Set(workouts.map((workout) => workout.goal))]
    .map((goal) => ({
      goal,
      count: workouts.filter((workout) => workout.goal === goal).length,
    }))
    .sort((a, b) => b.count - a.count);
  const totalSessions = workouts.length;
  const compatibleGoals: Record<string, string[]> = {
    Hipertrofia: ["Hipertrofia", "Fuerza"],
    Fuerza: ["Fuerza", "Hipertrofia"],
    "Pérdida de grasa": ["Pérdida de grasa", "Resistencia", "Fuerza", "Hipertrofia"],
    Resistencia: ["Resistencia", "Pérdida de grasa"],
    "Salud general": goalDistribution.map((entry) => entry.goal),
  };
  const compatible = compatibleGoals[profile.goal] ?? goalDistribution.map((entry) => entry.goal);
  const compatibleSessions = workouts.filter((workout) =>
    compatible.includes(workout.goal)
  ).length;
  const compatiblePct =
    totalSessions > 0 ? Math.round((compatibleSessions / totalSessions) * 100) : null;

  let verdict = "No hay sesiones suficientes para valorar la alineación con tu objetivo.";
  let recommendation =
    "Registra más sesiones para poder comparar tu entrenamiento con tu objetivo.";
  if (totalSessions > 0) {
    verdict =
      compatiblePct !== null && compatiblePct >= 70
        ? `${compatibleSessions} de ${totalSessions} sesiones son compatibles con tu objetivo de ${profile.goal}.`
        : `${compatibleSessions} de ${totalSessions} sesiones son compatibles con tu objetivo de ${profile.goal}. Las demás pueden ser complementarias; revisa la planificación con tu entrenador.`;
    recommendation =
      profile.goal === "Hipertrofia" || profile.goal === "Fuerza"
        ? "Las sesiones de fuerza e hipertrofia son compatibles. Ajusta el volumen y las cargas, no solo la etiqueta del objetivo."
        : profile.goal === "Pérdida de grasa"
          ? "El entrenamiento de fuerza es compatible con preservar masa muscular. No interpretes el peso como único indicador."
          : `Revisa que la distribución de sesiones encaje con tu objetivo de ${profile.goal}.`;
  }

  const weightNote =
    profile.targetWeight > 0
      ? `Peso actual ${profile.weight.toLocaleString("es-ES")} kg · objetivo configurado ${profile.targetWeight.toLocaleString(
          "es-ES"
        )} kg.`
      : "No hay un peso objetivo configurado en el perfil.";

  return {
    hasData: totalSessions > 0,
    goal: profile.goal,
    totalSessions,
    goalDistribution,
    compatibleSessions,
    compatiblePct,
    currentWeight: profile.weight,
    targetWeight: profile.targetWeight,
    verdict,
    recommendation,
    weightNote,
  };
}

function getSummary(
  progressions: ExerciseProgression[],
  muscle: MuscleBalanceAnalysis,
  recovery: RecoveryLoadAnalysis,
  body: BodyEvolutionAnalysis,
  profile: ClientProfileData
): ClientSummary {
  const progressCandidates = progressions
    .filter((progression) => progression.status === "progress")
    .sort(
      (a, b) =>
        Math.max(
          b.metrics.weight.deltaPct ?? 0,
          b.metrics.volume.deltaPct ?? 0
        ) -
        Math.max(
          a.metrics.weight.deltaPct ?? 0,
          a.metrics.volume.deltaPct ?? 0
        )
    );
  const progress = progressCandidates[0] ?? null;
  const limited = progressions
    .filter((progression) => progression.status === "limited")
    .sort((a, b) => b.sessions - a.sessions)[0];
  const greatestProgress: SummaryInsight = progress
    ? {
        title: `Progreso en ${progress.name}`,
        description: progress.statusDescription,
        evidence: [
          `${progress.sessions} sesiones en ${progress.weeks} semanas.`,
          progress.recommendation,
        ],
        tone: "positive",
      }
    : limited
      ? {
          title: `Progreso limitado en ${limited.name}`,
          description: limited.statusDescription,
          evidence: [`${limited.sessions} sesiones en ${limited.weeks} semanas.`],
          tone: "neutral",
        }
      : {
          title: "Sin un progreso destacado todavía",
          description:
            "No hay una mejora suficientemente respaldada por los registros del periodo.",
          evidence: [
            progressions.length > 0
              ? `${progressions.length} ejercicios analizados.`
              : "Sin ejercicios con registros comparables.",
          ],
          tone: "neutral",
        };

  const stagnation = progressions
    .filter((progression) => progression.status === "stagnation")
    .sort((a, b) => b.sessions - a.sessions)[0];
  const opportunity: SummaryInsight = stagnation
    ? {
        title: `Posible estancamiento en ${stagnation.name}`,
        description: stagnation.statusDescription,
        evidence: [
          `${stagnation.sessions} sesiones en ${stagnation.weeks} semanas.`,
          stagnation.recommendation,
        ],
        tone: "warning",
      }
    : recovery.missing.length > 0
        ? {
            title: "Faltan datos para interpretar la recuperación",
            description:
              "No hay RPE/RIR, descanso entre series, sueño o fatiga registrados.",
            evidence: ["La carga se puede describir, pero no diagnosticar sobreentrenamiento."],
            tone: "neutral",
          }
        : muscle.hasData && muscle.highest
          ? {
              title: "Distribución muscular para revisar",
              description: muscle.finding,
              evidence: [muscle.goalNote],
              tone: "neutral",
            }
          : {
              title: "Sin una oportunidad clara",
              description:
                "Los datos disponibles no muestran un problema que requiera una acción inmediata.",
              evidence: ["Mantén el registro para seguir evaluando."],
              tone: "neutral",
            };

  const nextStep: SummaryInsight = stagnation
    ? {
        title: "Revisa el ejercicio estancado",
        description: stagnation.recommendation,
        evidence: [`Carga actual: ${stagnation.metrics.weight.last ?? "sin carga externa"}.`],
        tone: "warning",
      }
    : recovery.missing.length > 0
      ? {
          title: "Completa los datos de recuperación",
          description:
            "Registra RPE/RIR, descanso entre series, sueño y fatiga para interpretar la carga interna sin inventar valores.",
          evidence: [
            "Sin esos datos solo se puede describir la carga externa.",
          ],
          tone: "neutral",
        }
      : progress
        ? {
            title: "Consolida el progreso",
            description: progress.recommendation,
            evidence: [progress.statusDescription],
            tone: "positive",
          }
        : limited
          ? {
              title: "Consolida la mejora parcial",
              description: limited.recommendation,
              evidence: [limited.statusDescription],
              tone: "neutral",
            }
          : {
              title: "Sigue registrando para decidir",
              description:
                "No hay evidencia suficiente para cambiar la carga. Registra más sesiones comparables.",
              evidence: [
                `Objetivo actual: ${profile.goal}.`,
                body.hasData
                  ? "También puedes revisar la evolución de medidas."
                  : "Registra peso y medidas si quieres contextualizar el progreso.",
              ],
              tone: "neutral",
            };

  return { greatestProgress, opportunity, nextStep };
}

function getNextSessionRecommendation(
  planning: PlanningAnalysis,
  progressions: ExerciseProgression[],
  allWorkouts: FinishedTraining[],
  now: Date
): NextSessionRecommendation {
  const assignments = getScheduleForClient(currentClient.id)
    .filter((assignment) => assignment.date >= toIso(now) && !assignment.completed)
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = assignments[0];
  if (!next) {
    return {
      hasNext: false,
      date: null,
      routine: null,
      focusExercise: null,
      suggestion:
        "No hay una próxima sesión planificada. Revisa tu calendario o pide a tu entrenador que asigne la siguiente sesión.",
      evidence: [planning.periodLabel],
      linkLabel: "Ver calendario",
      to: "/client/profile/calendar",
    };
  }

  const previousWorkouts = allWorkouts
    .filter((workout) => workout.date < next.date)
    .sort((a, b) => a.date.localeCompare(b.date));
  const previousSameRoutine = previousWorkouts
    .filter((workout) => workout.routine === next.routineName)
    .slice(-1)[0];
  const lastWorkout = previousSameRoutine ?? previousWorkouts[previousWorkouts.length - 1];
  const exerciseNames = lastWorkout?.exercises.map((exercise) => exercise.name) ?? [];
  const candidates = progressions.filter((progression) =>
    exerciseNames.includes(progression.name)
  );
  const sameRoutine = candidates.filter(
    (progression) => progression.routine === next.routineName
  );
  const focusPool = sameRoutine.length > 0 ? sameRoutine : candidates;
  const priority: ProgressionStatus[] = [
    "stagnation",
    "limited",
    "stable",
    "progress",
    "insufficient",
  ];
  const focus =
    priority
      .flatMap((status) => focusPool.filter((candidate) => candidate.status === status))
      .at(0) ?? null;

  if (!lastWorkout || !focus) {
    return {
      hasNext: true,
      date: next.date,
      routine: next.routineName,
      focusExercise: null,
      suggestion:
        "No hay una sesión previa de esta rutina con registros comparables. Registra la sesión para poder ajustar la próxima carga.",
      evidence: ["No se inventan cargas ni ejercicios sin registros previos."],
      linkLabel: "Abrir entrenamiento",
      to: "/client/training",
    };
  }

  const weight = focus.metrics.weight.last;
  const suggestion =
    focus.status === "progress" && focus.suggestedLoad !== null && weight !== null
      ? `En ${focus.name}, prueba ${focus.suggestedLoad.toLocaleString(
          "es-ES"
        )} kg si completas las repeticiones previstas con técnica y esfuerzo controlado; si no, mantén ${weight.toLocaleString(
          "es-ES"
        )} kg.`
      : focus.status === "limited" && focus.suggestedLoad !== null && weight !== null
        ? `En ${focus.name}, mantén ${weight.toLocaleString(
            "es-ES"
          )} kg y busca una repetición más antes de subir.`
        : focus.status === "stagnation" && weight !== null
          ? `En ${focus.name}, mantén ${weight.toLocaleString(
              "es-ES"
            )} kg y revisa técnica, descanso y RIR. No se propone bajar la carga sin una causa registrada.`
          : focus.recommendation;

  return {
    hasNext: true,
    date: next.date,
    routine: next.routineName,
    focusExercise: focus.name,
    suggestion,
    evidence: [
      focus.statusDescription,
      `Sesión previa: ${formatDate(workoutDate(lastWorkout))} · ${lastWorkout.routine}.`,
    ],
    linkLabel: "Abrir entrenamiento",
    to: "/client/training",
  };
}

function getHabits(
  progressions: ExerciseProgression[],
  planning: PlanningAnalysis,
  recovery: RecoveryLoadAnalysis,
  body: BodyEvolutionAnalysis,
  profile: ClientProfileData
): { personalized: string[]; general: string[] } {
  const personalized: string[] = [];
  const insufficient = progressions.filter(
    (progression) => progression.status === "insufficient"
  );
  const stagnation = progressions.filter(
    (progression) => progression.status === "stagnation"
  );

  if (insufficient.length > 0) {
    personalized.push(
      `Registra más sesiones comparables de ${insufficient
        .slice(0, 2)
        .map((progression) => progression.name)
        .join(", ")} para poder analizar su progresión.`
    );
  }
  if (stagnation.length > 0) {
    personalized.push(
      `Revisa técnica, RIR y descanso en ${stagnation
        .slice(0, 2)
        .map((progression) => progression.name)
        .join(", ")} antes de cambiar la carga.`
    );
  }
  if (planning.adherencePct !== null && planning.adherencePct < 100) {
    personalized.push(
      `Completa las ${planning.duePlanned - planning.completedDue} sesiones vencidas pendientes antes de añadir más volumen.`
    );
  }
  if (recovery.missing.length > 0) {
    personalized.push(
      "Registra RPE/RIR, descanso entre series, sueño y fatiga para interpretar la recuperación."
    );
  }
  if (!body.hasData) {
    personalized.push(
      "Registra peso y medidas en Perfil → Medidas para contextualizar la evolución corporal."
    );
  } else {
    personalized.push(
      "Mantén el registro periódico de medidas y compáralo con fuerza y volumen, no solo con el peso."
    );
  }
  if (profile.goal === "Pérdida de grasa") {
    personalized.push(
      "No interpretes cada cambio de peso como progreso o retroceso; usa la tendencia y el rendimiento."
    );
  }

  return {
    personalized: [...new Set(personalized)].slice(0, 4),
    general: [
      "Duerme entre 7 y 8 horas para favorecer la recuperación.",
      "Mantén una hidratación constante antes, durante y después del entrenamiento.",
      "Calienta y activa antes de cada sesión; no sustituye el calentamiento por series pesadas.",
    ],
  };
}

export function getClientAIAnalysis(
  profile: ClientProfileData,
  periodWeeks: number,
  measurements: Measurement[],
  now: Date = new Date()
): ClientAnalysis {
  const allWorkouts = getAllFinishedTrainings();
  const period = getAnalysisPeriod(allWorkouts, periodWeeks, now);
  const workouts = filterWorkouts(allWorkouts, period.from, period.to);
  const progressions = getExerciseProgressions(workouts);
  const muscle = getMuscleBalance(workouts, profile);
  const planning = getPlanningAnalysis(profile, now);
  const recovery = getRecoveryLoad(workouts, profile, periodWeeks);
  const body = getBodyEvolution(measurements, profile, periodWeeks);
  const goal = getGoalAlignment(workouts, profile);
  const summary = getSummary(
    progressions,
    muscle,
    recovery,
    body,
    profile
  );
  const nextSession = getNextSessionRecommendation(
    planning,
    progressions,
    allWorkouts,
    now
  );
  const habits = getHabits(progressions, planning, recovery, body, profile);

  return {
    period,
    progressions,
    muscle,
    planning,
    recovery,
    body,
    goal,
    summary,
    nextSession,
    habits,
  };
}

function rangeFromDates(
  from: Date,
  to: Date
): ReportRange {
  return {
    from: toIso(from),
    to: toIso(to),
    label: `${formatDate(from)} – ${formatDate(to)}`,
    days: Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1,
  };
}

export function getReportPeriodRanges(
  preset: "4w" | "3m" | "6m" | "custom",
  customFrom: string,
  customTo: string,
  now: Date = new Date()
): { periodA: ReportRange; periodB: ReportRange } | null {
  const allWorkouts = getAllFinishedTrainings();
  const latest = latestWorkoutDate(allWorkouts) ?? now;
  let periodA: ReportRange;

  if (preset === "custom") {
    const from = parseIso(customFrom);
    const to = parseIso(customTo);
    if (!from || !to || from > to) return null;
    periodA = rangeFromDates(from, to);
  } else {
    const weeks = preset === "4w" ? 4 : preset === "3m" ? 12 : 26;
    const start = addDays(latest, -(weeks * 7 - 1));
    periodA = rangeFromDates(start, latest);
  }

  const aFrom = parseIso(periodA.from);
  const aTo = parseIso(periodA.to);
  if (!aFrom || !aTo) return null;
  const days = periodA.days;
  const bTo = addDays(aFrom, -1);
  const bFrom = addDays(bTo, -(days - 1));
  const periodB = rangeFromDates(bFrom, bTo);
  return { periodA, periodB };
}

function periodMetrics(
  workouts: FinishedTraining[],
  exerciseName: string
): {
  sessions: number;
  volume: number;
  avgVolume: number;
  exerciseFinal: number | null;
  exerciseUnit: string;
  exerciseMetric: string;
  exerciseRoutine: string | null;
} {
  const sessions = workouts.length;
  const volume = Math.round(sum(workouts.map((workout) => workout.volume)));
  const points = workouts.flatMap((workout) => {
    const exercise = workout.exercises.find((entry) => entry.name === exerciseName);
    return exercise ? [exercisePoint(workout, exercise)] : [];
  });
  const weightValues = metricValues(points, "weight");
  const repsValues = metricValues(points, "reps");
  const useWeight = weightValues.length > 0;
  const values = useWeight ? weightValues : repsValues;
  return {
    sessions,
    volume,
    avgVolume: sessions > 0 ? Math.round(volume / sessions) : 0,
    exerciseFinal: values.length > 0 ? values[values.length - 1] : null,
    exerciseUnit: useWeight ? " kg" : "",
    exerciseMetric: useWeight ? "Última carga registrada" : "Últimas repeticiones registradas",
    exerciseRoutine: points[points.length - 1]?.routine ?? null,
  };
}

export function getPeriodComparison(
  ranges: { periodA: ReportRange; periodB: ReportRange },
  exerciseName: string
): ReportComparison {
  const allWorkouts = getAllFinishedTrainings();
  const a = filterWorkouts(
    allWorkouts,
    ranges.periodA.from,
    ranges.periodA.to
  );
  const b = filterWorkouts(
    allWorkouts,
    ranges.periodB.from,
    ranges.periodB.to
  );
  const metricsA = periodMetrics(a, exerciseName);
  const metricsB = periodMetrics(b, exerciseName);
  const variation = (current: number, previous: number): number | null =>
    previous > 0 ? round1(((current - previous) / previous) * 100) : null;

  const rows = [
    {
      label: "Sesiones",
      a: String(metricsA.sessions),
      b: String(metricsB.sessions),
      diff: metricsA.sessions - metricsB.sessions,
      variationPct: variation(metricsA.sessions, metricsB.sessions),
      unit: "",
    },
    {
      label: "Volumen total",
      a: `${metricsA.volume.toLocaleString("es-ES")} kg`,
      b: `${metricsB.volume.toLocaleString("es-ES")} kg`,
      diff: metricsA.volume - metricsB.volume,
      variationPct: variation(metricsA.volume, metricsB.volume),
      unit: " kg",
    },
    {
      label: "Volumen por sesión",
      a: `${metricsA.avgVolume.toLocaleString("es-ES")} kg`,
      b: `${metricsB.avgVolume.toLocaleString("es-ES")} kg`,
      diff: metricsA.avgVolume - metricsB.avgVolume,
      variationPct: variation(metricsA.avgVolume, metricsB.avgVolume),
      unit: " kg",
    },
    {
      label: metricsA.exerciseMetric,
      a:
        metricsA.exerciseFinal === null
          ? "Sin datos"
          : `${metricsA.exerciseFinal.toLocaleString("es-ES")}${metricsA.exerciseUnit}`,
      b:
        metricsB.exerciseFinal === null
          ? "Sin datos"
          : `${metricsB.exerciseFinal.toLocaleString("es-ES")}${metricsB.exerciseUnit}`,
      diff:
        metricsA.exerciseFinal !== null && metricsB.exerciseFinal !== null
          ? round1(metricsA.exerciseFinal - metricsB.exerciseFinal)
          : null,
      variationPct:
        metricsA.exerciseFinal !== null && metricsB.exerciseFinal !== null
          ? variation(metricsA.exerciseFinal, metricsB.exerciseFinal)
          : null,
      unit: metricsA.exerciseUnit,
    },
  ];

  const notes: string[] = [];
  if (ranges.periodA.days !== ranges.periodB.days) {
    notes.push("Los periodos tienen duraciones distintas; interpreta la comparación con cautela.");
  }
  if (metricsA.sessions !== metricsB.sessions) {
    notes.push(
      "El número de sesiones difiere entre periodos; el volumen total puede estar influido por esa diferencia."
    );
  }
  if (metricsA.exerciseFinal === null || metricsB.exerciseFinal === null) {
    notes.push(`No hay datos comparables de ${exerciseName} en uno de los periodos.`);
  } else if (
    metricsA.exerciseRoutine !== null &&
    metricsB.exerciseRoutine !== null &&
    metricsA.exerciseRoutine !== metricsB.exerciseRoutine
  ) {
    notes.push(
      `La última carga de ${exerciseName} corresponde a rutinas distintas (${metricsA.exerciseRoutine} / ${metricsB.exerciseRoutine}); no es una comparación directa de rendimiento.`
    );
  }

  return {
    periodA: ranges.periodA,
    periodB: ranges.periodB,
    rows,
    sessionsA: metricsA.sessions,
    sessionsB: metricsB.sessions,
    notes,
  };
}
