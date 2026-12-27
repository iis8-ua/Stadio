import type { LucideIcon } from "lucide-react";
import { CalendarCheck, CalendarDays, Dumbbell, Scale, Target, TrendingUp } from "lucide-react";
import type { FinishedTraining } from "../training/trainingHistory";

export type GoalType = "frequency" | "weight" | "strength" | "monthly" | "volume" | "custom";
export type StrengthMarkType = "load" | "reps";
export type VolumePeriod = "week" | "month";

/** Objetivo personal del cliente. */
export interface Goal {
  id: string;
  type: GoalType;
  name: string;
  startDate: string;
  deadline?: string;
  /** Frecuencia: entrenamientos por semana. */
  weeklyFrequency?: number;
  /** Constancia: entrenamientos por mes. */
  monthlyCount?: number;
  /** Peso: objetivo e inicial (kg). */
  targetWeight?: number;
  initialWeight?: number;
  /** Fuerza: ejercicio y tipo de marca. */
  exercise?: string;
  markType?: StrengthMarkType;
  targetValue?: number;
  /** Fuerza (repeticiones): carga de referencia. */
  repLoad?: number;
  /** Volumen. */
  volumeTarget?: number;
  volumePeriod?: VolumePeriod;
  /** Personalizado. */
  description?: string;
  customValue?: number;
  customUnit?: string;
}

export const GOAL_TYPES: { id: GoalType; label: string; description: string; icon: LucideIcon }[] = [
  { id: "frequency", label: "Frecuencia de entrenamiento", description: "Entrenamientos por semana", icon: CalendarDays },
  { id: "weight", label: "Peso corporal", description: "Alcanzar un peso objetivo", icon: Scale },
  { id: "strength", label: "Fuerza en un ejercicio", description: "Carga máxima o repeticiones", icon: Dumbbell },
  { id: "monthly", label: "Constancia mensual", description: "Entrenamientos por mes", icon: CalendarCheck },
  { id: "volume", label: "Volumen de entrenamiento", description: "Volumen semanal o mensual", icon: TrendingUp },
  { id: "custom", label: "Personalizado", description: "Define tu propia meta", icon: Target },
];

export const GOAL_TYPE_LABEL: Record<GoalType, string> = Object.fromEntries(
  GOAL_TYPES.map((t) => [t.id, t.label])
) as Record<GoalType, string>;

export const GOAL_TYPE_ICON: Record<GoalType, LucideIcon> = Object.fromEntries(
  GOAL_TYPES.map((t) => [t.id, t.icon])
) as Record<GoalType, LucideIcon>;

/** Objetivos de demostración (mock). */
export const MOCK_GOALS: Goal[] = [
  { id: "goal-1", type: "frequency", name: "Entrenar 4 días por semana", startDate: "2026-06-01", weeklyFrequency: 4 },
  {
    id: "goal-2",
    type: "strength",
    name: "Mejorar press banca",
    startDate: "2026-06-01",
    exercise: "Press banca",
    markType: "load",
    targetValue: 95,
  },
  { id: "goal-3", type: "weight", name: "Alcanzar 72 kg", startDate: "2026-06-01", initialWeight: 80, targetWeight: 72 },
];

let goalSeq = MOCK_GOALS.length;
export function newGoalId(): string {
  goalSeq += 1;
  return `goal-${goalSeq}`;
}

export interface GoalProgress {
  pct: number;
  currentLabel: string;
  hasData: boolean;
}

const DAY = 24 * 3600 * 1000;

function daysBetween(a: string, b: string): number {
  return Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / DAY);
}

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function goalTargetLabel(goal: Goal): string {
  switch (goal.type) {
    case "frequency":
      return `${goal.weeklyFrequency ?? "—"} días/semana`;
    case "monthly":
      return `${goal.monthlyCount ?? "—"} entrenamientos/mes`;
    case "weight":
      return `${goal.targetWeight ?? "—"} kg`;
    case "strength":
      return goal.markType === "reps"
        ? `${goal.targetValue ?? "—"} reps @ ${goal.repLoad ?? "—"} kg`
        : `${goal.targetValue ?? "—"} kg`;
    case "volume":
      return `${goal.volumeTarget ?? "—"} kg (${goal.volumePeriod === "month" ? "mensual" : "semanal"})`;
    case "custom":
      return `${goal.customValue ?? "—"} ${goal.customUnit ?? ""}`.trim();
  }
}

/**
 * Progreso calculado a partir de los datos reales disponibles.
 * Devuelve `null` cuando no hay fuente de datos para calcularlo
 * (personalizado, peso sin peso inicial, etc.).
 */
export function computeGoalProgress(
  goal: Goal,
  workouts: FinishedTraining[],
  currentWeight: number
): GoalProgress | null {
  const ref = workouts.length > 0 ? workouts[workouts.length - 1].date : "2026-08-31";
  const end = goal.deadline && goal.deadline < ref ? goal.deadline : ref;
  const scoped = workouts.filter((w) => w.date >= goal.startDate && w.date <= end);

  switch (goal.type) {
    case "frequency": {
      const target = goal.weeklyFrequency ?? 0;
      if (target <= 0) return null;
      const weeks = Math.max(1, daysBetween(goal.startDate, end) / 7);
      const current = scoped.length / weeks;
      return { pct: clampPct((current / target) * 100), currentLabel: `${current.toFixed(1)} de ${target} / semana`, hasData: true };
    }
    case "monthly": {
      const target = goal.monthlyCount ?? 0;
      if (target <= 0) return null;
      const refMonth = ref.slice(0, 7);
      const current = workouts.filter((w) => w.date.slice(0, 7) === refMonth).length;
      return { pct: clampPct((current / target) * 100), currentLabel: `${current} de ${target} este mes`, hasData: true };
    }
    case "strength": {
      const target = goal.targetValue ?? 0;
      if (!goal.exercise || target <= 0) return null;
      if (goal.markType === "reps") {
        const load = goal.repLoad ?? 0;
        let best = 0;
        for (const w of scoped) {
          for (const e of w.exercises) {
            if (e.name === goal.exercise && e.weight >= load) {
              const reps = Number.parseInt(e.reps, 10) || 0;
              if (reps > best) best = reps;
            }
          }
        }
        return {
          pct: clampPct((best / target) * 100),
          currentLabel: `${best} de ${target} reps @ ${load} kg`,
          hasData: best > 0,
        };
      }
      let best = 0;
      for (const w of scoped) {
        for (const e of w.exercises) {
          if (e.name === goal.exercise && e.weight > best) best = e.weight;
        }
      }
      return { pct: clampPct((best / target) * 100), currentLabel: `${best} de ${target} kg`, hasData: best > 0 };
    }
    case "volume": {
      const target = goal.volumeTarget ?? 0;
      if (target <= 0 || !goal.volumePeriod) return null;
      const windowDays = goal.volumePeriod === "week" ? 7 : 30;
      const from = new Date(new Date(`${ref}T12:00:00`).getTime() - windowDays * DAY).toISOString().slice(0, 10);
      const total = workouts.filter((w) => w.date >= from && w.date <= ref).reduce((a, w) => a + w.volume, 0);
      return {
        pct: clampPct((total / target) * 100),
        currentLabel: `${total.toLocaleString("es-ES")} de ${target.toLocaleString("es-ES")} kg`,
        hasData: total > 0,
      };
    }
    case "weight": {
      if (!goal.initialWeight || !goal.targetWeight) return null;
      const total = goal.targetWeight - goal.initialWeight;
      if (total === 0) return null;
      const done = currentWeight - goal.initialWeight;
      return {
        pct: clampPct((done / total) * 100),
        currentLabel: `${currentWeight.toLocaleString("es-ES")} de ${goal.targetWeight.toLocaleString("es-ES")} kg`,
        hasData: true,
      };
    }
    case "custom":
      return null;
  }
}
