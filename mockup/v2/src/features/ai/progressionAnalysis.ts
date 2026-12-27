import type { Client } from "../../types";
import {
  getClientMeasurements,
  getClientTrainingLogs,
  type BodyMeasurement,
  type WorkoutSet,
} from "./progressionData";

export type AnalysisConfidence = "high" | "medium" | "low";

export interface StagnationFinding {
  id: string;
  exercise: string;
  muscle: string;
  periodLabel: string;
  sessions: number;
  weeks: number;
  firstWeight: number;
  lastWeight: number;
  weightChange: number;
  firstReps: number;
  lastReps: number;
  repsChange: number;
  volumeChangePct: number;
  avgRir: number | null;
  avgRpe: number | null;
  avgRest: number | null;
  reason: string;
  confidence: AnalysisConfidence;
  action: string;
}

export interface MuscleBalanceEntry {
  muscle: string;
  sets: number;
  sharePct: number;
}

export interface MuscleBalanceAnalysis {
  entries: MuscleBalanceEntry[];
  totalSets: number;
  lowest: MuscleBalanceEntry | null;
  highest: MuscleBalanceEntry | null;
  imbalance: boolean;
  finding: string;
  limitation: string | null;
}

export interface BodyEvolutionAnalysis {
  measurements: BodyMeasurement[];
  first: BodyMeasurement | null;
  last: BodyMeasurement | null;
  hasEnoughData: boolean;
  message: string;
  weightChange: number | null;
  weightChangePct: number | null;
  targetWeight: number;
  waistChange: number | null;
  leanMassChange: number | null;
  trendLabel: string;
  trainingRelation: string | null;
  periodLabel: string;
}

export interface ProgressionAction {
  id: string;
  title: string;
  clientId: string;
  clientName: string;
  finding: string;
  data: string;
  action: string;
  priority: "high" | "medium" | "low";
  to: string;
  linkLabel: string;
}

export interface ClientProgressionAnalysis {
  clientId: string;
  clientName: string;
  stagnation: {
    findings: StagnationFinding[];
    evaluatedExercises: number;
    insufficient: boolean;
    message: string;
  };
  muscleBalance: MuscleBalanceAnalysis;
  bodyEvolution: BodyEvolutionAnalysis;
  actions: ProgressionAction[];
}

const MONTHS_SHORT = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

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

function shortDate(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]}`;
}

function average(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function topWeight(sets: WorkoutSet[]): number {
  return Math.max(...sets.map((set) => set.weight));
}

function topReps(sets: WorkoutSet[]): number {
  return Math.max(...sets.map((set) => set.reps));
}

function volumeOf(sets: WorkoutSet[]): number {
  return sets.reduce((total, set) => total + set.weight * set.reps, 0);
}

function confidenceRank(confidence: AnalysisConfidence): number {
  return confidence === "high" ? 0 : confidence === "medium" ? 1 : 2;
}

/**
 * Regla orientativa: se señala una diferencia relativa de al menos 4 veces
 * entre el grupo con más y menos series, o un grupo por debajo del 10% del
 * volumen total del cliente. No es un umbral universal de volumen óptimo.
 */
const IMBALANCE_RATIO = 4;
const LOW_SHARE_PCT = 10;

/** Tolerancia orientativa para considerar que el peso corporal no cambia. */
const STABLE_WEIGHT_KG = 0.3;

export function getClientProgressionAnalysis(
  client: Client,
  periodWeeks: number,
  now: Date = new Date()
): ClientProgressionAnalysis {
  const currentMonday = mondayOf(now);
  const windowStart = addDays(currentMonday, -7 * periodWeeks);
  const startIso = toIso(windowStart);
  const endIso = toIso(currentMonday);

  const logs = getClientTrainingLogs(client.id).filter(
    (log) => log.date >= startIso && log.date < endIso
  );
  const measurements = getClientMeasurements(client.id).filter(
    (measurement) => measurement.date >= startIso && measurement.date < endIso
  );

  const exerciseMap = new Map<
    string,
    { muscle: string; sessions: { date: string; sets: WorkoutSet[] }[] }
  >();

  for (const log of logs) {
    for (const exercise of log.exercises) {
      const entry = exerciseMap.get(exercise.name) ?? {
        muscle: exercise.muscle,
        sessions: [],
      };
      entry.sessions.push({ date: log.date, sets: exercise.sets });
      exerciseMap.set(exercise.name, entry);
    }
  }

  const findings: StagnationFinding[] = [];
  let evaluatedExercises = 0;

  for (const [exerciseName, entry] of exerciseMap.entries()) {
    const sessions = [...entry.sessions].sort((a, b) => a.date.localeCompare(b.date));
    const distinctWeeks = new Set(
      sessions.map((session) => toIso(mondayOf(new Date(`${session.date}T12:00:00`))))
    ).size;

    if (sessions.length < 4 || distinctWeeks < 3) continue;
    evaluatedExercises += 1;

    const firstSessions = sessions.slice(0, Math.min(2, sessions.length));
    const lastSessions = sessions.slice(-Math.min(2, sessions.length));

    const firstWeight = average(firstSessions.map((session) => topWeight(session.sets)));
    const lastWeight = average(lastSessions.map((session) => topWeight(session.sets)));
    const firstReps = average(firstSessions.map((session) => topReps(session.sets)));
    const lastReps = average(lastSessions.map((session) => topReps(session.sets)));
    const firstVolume = average(firstSessions.map((session) => volumeOf(session.sets)));
    const lastVolume = average(lastSessions.map((session) => volumeOf(session.sets)));

    const weightChange = lastWeight - firstWeight;
    const repsChange = lastReps - firstReps;
    const volumeChangePct =
      firstVolume > 0 ? ((lastVolume - firstVolume) / firstVolume) * 100 : 0;

    const noWeightProgress = weightChange <= 0.01;
    const noRepsProgress = repsChange <= 0;
    const noVolumeProgress = volumeChangePct <= 1;

    if (!(noWeightProgress && noRepsProgress && noVolumeProgress)) continue;

    const allSets = sessions.flatMap((session) => session.sets);
    const rirValues = allSets
      .map((set) => set.rir)
      .filter((value): value is number => typeof value === "number");
    const rpeValues = allSets
      .map((set) => set.rpe)
      .filter((value): value is number => typeof value === "number");
    const restValues = allSets
      .map((set) => set.rest)
      .filter((value): value is number => typeof value === "number");

    const confidence: AnalysisConfidence =
      sessions.length >= 8 && distinctWeeks >= 4
        ? "high"
        : sessions.length >= 5 && distinctWeeks >= 3
          ? "medium"
          : "low";

    const weightText =
      firstWeight === 0 && lastWeight === 0
        ? "peso corporal"
        : `${firstWeight.toFixed(1)} kg → ${lastWeight.toFixed(1)} kg`;

    const periodLabel = `${shortDate(sessions[0].date)} – ${shortDate(
      sessions[sessions.length - 1].date
    )}`;

    findings.push({
      id: `stagnation-${client.id}-${exerciseName}`,
      exercise: exerciseName,
      muscle: entry.muscle,
      periodLabel,
      sessions: sessions.length,
      weeks: distinctWeeks,
      firstWeight,
      lastWeight,
      weightChange,
      firstReps,
      lastReps,
      repsChange,
      volumeChangePct,
      avgRir: rirValues.length > 0 ? average(rirValues) : null,
      avgRpe: rpeValues.length > 0 ? average(rpeValues) : null,
      avgRest: restValues.length > 0 ? average(restValues) : null,
      reason: `En ${distinctWeeks} semanas y ${sessions.length} sesiones, la carga no progresa (${weightText}), las repeticiones se mantienen (${firstReps.toFixed(
        0
      )} → ${lastReps.toFixed(0)}) y el volumen no aumenta (${volumeChangePct.toFixed(
        1
      )}%).`,
      confidence,
      action:
        "Revisa las repeticiones, el RIR/RPE, la técnica y la regularidad de las sesiones antes de modificar la planificación.",
    });
  }

  findings.sort(
    (a, b) =>
      confidenceRank(a.confidence) - confidenceRank(b.confidence) ||
      b.sessions - a.sessions ||
      a.exercise.localeCompare(b.exercise, "es")
  );

  const muscleMap = new Map<string, number>();
  for (const log of logs) {
    for (const exercise of log.exercises) {
      muscleMap.set(
        exercise.muscle,
        (muscleMap.get(exercise.muscle) ?? 0) + exercise.sets.length
      );
    }
  }

  const totalSets = [...muscleMap.values()].reduce((total, sets) => total + sets, 0);
  const entries: MuscleBalanceEntry[] = [...muscleMap.entries()]
    .map(([muscle, sets]) => ({
      muscle,
      sets,
      sharePct: totalSets > 0 ? Math.round((sets / totalSets) * 100) : 0,
    }))
    .sort((a, b) => b.sets - a.sets);

  const highest = entries[0] ?? null;
  const lowest = entries.length > 1 ? entries[entries.length - 1] : null;
  const imbalance =
    totalSets > 0 &&
    highest !== null &&
    lowest !== null &&
    (highest.sets >= lowest.sets * IMBALANCE_RATIO || lowest.sharePct < LOW_SHARE_PCT);

  const muscleBalance: MuscleBalanceAnalysis = {
    entries,
    totalSets,
    lowest,
    highest,
    imbalance,
    finding:
      totalSets === 0
        ? "Datos insuficientes para analizar el equilibrio muscular."
        : imbalance && highest && lowest
          ? `El volumen registrado se concentra en ${highest.muscle} (${highest.sharePct}% del total), mientras que ${lowest.muscle} representa el ${lowest.sharePct}%. Revisa si esta distribución encaja con el objetivo y la planificación del cliente.`
          : "La distribución de series entre grupos musculares no muestra diferencias extremas en el periodo.",
    limitation:
      totalSets > 0
        ? "Los ejercicios compuestos se asignan a su grupo principal; no se reparte el volumen entre músculos secundarios. La comparación con el volumen planificado requiere unificar rutinas y registros de sesiones."
        : null,
  };

  const firstMeasurement = measurements[0] ?? null;
  const lastMeasurement = measurements[measurements.length - 1] ?? null;
  const spanDays =
    firstMeasurement && lastMeasurement
      ? (new Date(`${lastMeasurement.date}T12:00:00`).getTime() -
          new Date(`${firstMeasurement.date}T12:00:00`).getTime()) /
        86400000
      : 0;
  const hasEnoughMeasurements =
    measurements.length >= 3 && spanDays >= 21 && firstMeasurement && lastMeasurement;

  let bodyEvolution: BodyEvolutionAnalysis;

  if (!hasEnoughMeasurements) {
    bodyEvolution = {
      measurements,
      first: firstMeasurement,
      last: lastMeasurement,
      hasEnoughData: false,
      message:
        "Datos insuficientes para analizar la evolución corporal. Se necesitan al menos 3 registros en el periodo.",
      weightChange: null,
      weightChangePct: null,
      targetWeight: client.targetWeight,
      waistChange: null,
      leanMassChange: null,
      trendLabel: "Sin datos",
      trainingRelation: null,
      periodLabel:
        firstMeasurement && lastMeasurement
          ? `${shortDate(firstMeasurement.date)} – ${shortDate(lastMeasurement.date)}`
          : "Sin datos",
    };
  } else {
    const weightChange = round1(lastMeasurement.weight - firstMeasurement.weight);
    const weightChangePct = round1((weightChange / firstMeasurement.weight) * 100);
    const waistChange =
      firstMeasurement.waist !== undefined && lastMeasurement.waist !== undefined
        ? round1(lastMeasurement.waist - firstMeasurement.waist)
        : null;
    const leanMassChange =
      firstMeasurement.leanMass !== undefined && lastMeasurement.leanMass !== undefined
        ? round1(lastMeasurement.leanMass - firstMeasurement.leanMass)
        : null;

    const trendLabel =
      Math.abs(weightChange) < STABLE_WEIGHT_KG
        ? "Sin cambios relevantes"
        : weightChange < 0
          ? "Tendencia descendente"
          : "Tendencia ascendente";

    const loadChanges: number[] = [];
    for (const entry of exerciseMap.values()) {
      const sessions = [...entry.sessions].sort((a, b) => a.date.localeCompare(b.date));
      if (sessions.length < 2) continue;
      const firstWeight = topWeight(sessions[0].sets);
      const lastWeight = topWeight(sessions[sessions.length - 1].sets);
      if (firstWeight > 0) {
        loadChanges.push(((lastWeight - firstWeight) / firstWeight) * 100);
      }
    }
    const avgLoadChange = loadChanges.length > 0 ? average(loadChanges) : null;

    bodyEvolution = {
      measurements,
      first: firstMeasurement,
      last: lastMeasurement,
      hasEnoughData: true,
      message: "",
      weightChange,
      weightChangePct,
      targetWeight: client.targetWeight,
      waistChange,
      leanMassChange,
      trendLabel,
      trainingRelation:
        avgLoadChange === null
          ? null
          : `Carga media de los ejercicios: ${avgLoadChange > 0 ? "+" : ""}${avgLoadChange.toFixed(
              1
            )}% en el periodo.`,
      periodLabel: `${shortDate(firstMeasurement.date)} – ${shortDate(
        lastMeasurement.date
      )}`,
    };
  }

  const actions: ProgressionAction[] = [];

  for (const finding of findings.slice(0, 2)) {
    actions.push({
      id: finding.id,
      title: `Revisar progresión de ${finding.exercise}`,
      clientId: client.id,
      clientName: client.name,
      finding: finding.reason,
      data: `Periodo: ${finding.periodLabel} · ${finding.sessions} sesiones · Carga: ${finding.firstWeight.toFixed(
        1
      )} → ${finding.lastWeight.toFixed(1)} kg · Volumen: ${finding.volumeChangePct.toFixed(1)}%`,
      action: finding.action,
      priority:
        finding.confidence === "high"
          ? "high"
          : finding.confidence === "medium"
            ? "medium"
            : "low",
      to: `/trainer/clients/${client.id}`,
      linkLabel: "Ver ficha",
    });
  }

  if (muscleBalance.imbalance && muscleBalance.highest && muscleBalance.lowest) {
    actions.push({
      id: `muscle-${client.id}`,
      title: "Revisar equilibrio muscular",
      clientId: client.id,
      clientName: client.name,
      finding: `El grupo ${muscleBalance.lowest.muscle} representa el ${muscleBalance.lowest.sharePct}% del volumen registrado.`,
      data: `Mayor volumen: ${muscleBalance.highest.muscle} (${muscleBalance.highest.sharePct}%). Menor: ${muscleBalance.lowest.muscle} (${muscleBalance.lowest.sharePct}%).`,
      action:
        "Comprueba si la distribución encaja con el objetivo y la rutina del cliente antes de modificarla.",
      priority: "medium",
      to: `/trainer/clients/${client.id}`,
      linkLabel: "Ver ficha",
    });
  }

  if (bodyEvolution.hasEnoughData && bodyEvolution.first && bodyEvolution.last) {
    actions.push({
      id: `body-${client.id}`,
      title: "Revisar evolución corporal",
      clientId: client.id,
      clientName: client.name,
      finding: `Peso: ${bodyEvolution.first.weight.toFixed(1)} → ${bodyEvolution.last.weight.toFixed(
        1
      )} kg (${bodyEvolution.weightChange! > 0 ? "+" : ""}${bodyEvolution.weightChange!.toFixed(
        1
      )} kg).`,
      data: `Objetivo registrado: ${bodyEvolution.targetWeight.toFixed(1)} kg.${
        bodyEvolution.waistChange !== null
          ? ` Cintura: ${bodyEvolution.waistChange > 0 ? "+" : ""}${bodyEvolution.waistChange.toFixed(1)} cm.`
          : ""
      }${
        bodyEvolution.leanMassChange !== null
          ? ` Masa magra: ${bodyEvolution.leanMassChange > 0 ? "+" : ""}${bodyEvolution.leanMassChange.toFixed(1)} kg.`
          : ""
      }`,
      action:
        "Contrasta la evolución corporal con los registros de entrenamiento antes de ajustar la planificación.",
      priority: "low",
      to: `/trainer/clients/${client.id}`,
      linkLabel: "Ver ficha",
    });
  }

  return {
    clientId: client.id,
    clientName: client.name,
    stagnation: {
      findings: findings.slice(0, 3),
      evaluatedExercises,
      insufficient: evaluatedExercises === 0,
      message:
        evaluatedExercises === 0
          ? "Datos insuficientes para evaluar la progresión."
          : findings.length === 0
            ? "No se detectan estancamientos claros en el periodo seleccionado."
            : "",
    },
    muscleBalance,
    bodyEvolution,
    actions: actions.slice(0, 3),
  };
}
