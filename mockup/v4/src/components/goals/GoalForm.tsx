import { useEffect, useRef, useState } from "react";
import { Field, Input, Select, Textarea } from "../Input";
import { Button } from "../Button";
import {
  GOAL_TYPES,
  goalTargetLabel,
  newGoalId,
  type Goal,
  type GoalType,
  type StrengthMarkType,
  type VolumePeriod,
} from "../../features/goals/goals";
import { PROGRESS_EXERCISES } from "../../data/progress";

interface Draft {
  type: GoalType;
  name: string;
  startDate: string;
  deadline: string;
  weeklyFrequency: string;
  monthlyCount: string;
  targetWeight: string;
  initialWeight: string;
  exercise: string;
  markType: StrengthMarkType;
  targetValue: string;
  repLoad: string;
  volumeTarget: string;
  volumePeriod: VolumePeriod | "";
  description: string;
  customValue: string;
  customUnit: string;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function draftFromGoal(goal?: Goal): Draft {
  return {
    type: goal?.type ?? "frequency",
    name: goal?.name ?? "",
    startDate: goal?.startDate ?? todayIso(),
    deadline: goal?.deadline ?? "",
    weeklyFrequency: goal?.weeklyFrequency != null ? String(goal.weeklyFrequency) : "",
    monthlyCount: goal?.monthlyCount != null ? String(goal.monthlyCount) : "",
    targetWeight: goal?.targetWeight != null ? String(goal.targetWeight) : "",
    initialWeight: goal?.initialWeight != null ? String(goal.initialWeight) : "",
    exercise: goal?.exercise ?? "",
    markType: goal?.markType ?? "load",
    targetValue: goal?.targetValue != null ? String(goal.targetValue) : "",
    repLoad: goal?.repLoad != null ? String(goal.repLoad) : "",
    volumeTarget: goal?.volumeTarget != null ? String(goal.volumeTarget) : "",
    volumePeriod: goal?.volumePeriod ?? "",
    description: goal?.description ?? "",
    customValue: goal?.customValue != null ? String(goal.customValue) : "",
    customUnit: goal?.customUnit ?? "",
  };
}

/** Campos numéricos con hasta 2 decimales. */
const DECIMAL_RE = /^\d+([.,]\d{1,2})?$/;

function toNumber(value: string): number {
  return Number(value.replace(",", "."));
}

interface GoalFormProps {
  initial?: Goal;
  existingGoals: Goal[];
  onSubmit: (goal: Goal) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export function GoalForm({ initial, existingGoals, onSubmit, onCancel, onDirtyChange }: GoalFormProps) {
  const [draft, setDraft] = useState<Draft>(() => draftFromGoal(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const baseline = useRef(JSON.stringify(draftFromGoal(initial)));

  useEffect(() => {
    onDirtyChange?.(JSON.stringify(draft) !== baseline.current);
  }, [draft, onDirtyChange]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  // Al cambiar el tipo se descartan los campos incompatibles.
  const changeType = (type: GoalType) => {
    setDraft((d) => ({ ...draftFromGoal(), type, name: d.name, startDate: d.startDate, deadline: d.deadline }));
  };

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};
    const name = draft.name.trim();
    if (!name) next.name = "El nombre es obligatorio";
    else if (name.length < 3 || name.length > 60) next.name = "El nombre debe tener entre 3 y 60 caracteres";

    if (!draft.startDate) next.startDate = "La fecha de inicio es obligatoria";
    if (draft.deadline && draft.startDate && draft.deadline < draft.startDate) {
      next.deadline = "La fecha límite no puede ser anterior a la fecha de inicio";
    }

    if (draft.type === "frequency") {
      const n = toNumber(draft.weeklyFrequency);
      if (!draft.weeklyFrequency) next.weeklyFrequency = "Indica los entrenamientos por semana";
      else if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 7) next.weeklyFrequency = "Debe ser un número entero entre 1 y 7";
    } else if (draft.type === "monthly") {
      const n = toNumber(draft.monthlyCount);
      if (!draft.monthlyCount) next.monthlyCount = "Indica los entrenamientos por mes";
      else if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 31) next.monthlyCount = "Debe ser un número entero entre 1 y 31";
    } else if (draft.type === "weight") {
      if (!draft.targetWeight || !DECIMAL_RE.test(draft.targetWeight) || toNumber(draft.targetWeight) <= 0) {
        next.targetWeight = "Introduce un peso objetivo positivo (máx. 2 decimales)";
      }
      if (draft.initialWeight && (!DECIMAL_RE.test(draft.initialWeight) || toNumber(draft.initialWeight) <= 0)) {
        next.initialWeight = "Introduce un peso inicial válido o déjalo vacío";
      }
    } else if (draft.type === "strength") {
      if (!draft.exercise) next.exercise = "Selecciona un ejercicio";
      const n = toNumber(draft.targetValue);
      if (!draft.targetValue) next.targetValue = "Indica el valor objetivo";
      else if (!Number.isFinite(n) || n <= 0) next.targetValue = "El valor debe ser positivo";
      else if (draft.markType === "reps" && !Number.isInteger(n)) next.targetValue = "Las repeticiones deben ser un número entero";
      if (draft.markType === "reps") {
        const l = toNumber(draft.repLoad);
        if (!draft.repLoad || !Number.isFinite(l) || l <= 0) next.repLoad = "Indica la carga de referencia (kg)";
      }
    } else if (draft.type === "volume") {
      const n = toNumber(draft.volumeTarget);
      if (!draft.volumeTarget || !Number.isFinite(n) || n <= 0) next.volumeTarget = "Introduce un volumen objetivo positivo";
      if (!draft.volumePeriod) next.volumePeriod = "Selecciona el periodo de referencia";
    } else if (draft.type === "custom") {
      if (draft.description.length > 200) next.description = "La descripción no puede superar 200 caracteres";
      const n = toNumber(draft.customValue);
      if (!draft.customValue || !Number.isFinite(n) || n <= 0) next.customValue = "Introduce el valor objetivo";
      if (!draft.customUnit.trim()) next.customUnit = "Indica la unidad";
    }

    // Duplicados evidentes (mismo tipo + nombre + meta).
    const built = buildGoal("__check__");
    const duplicate = existingGoals.some(
      (g) =>
        g.id !== initial?.id &&
        g.type === built.type &&
        g.name.trim().toLowerCase() === built.name.toLowerCase() &&
        goalTargetLabel(g) === goalTargetLabel(built)
    );
    if (duplicate) next.name = "Ya existe un objetivo con el mismo nombre y meta";

    return next;
  };

  const buildGoal = (id: string): Goal => {
    const goal: Goal = {
      id,
      type: draft.type,
      name: draft.name.trim(),
      startDate: draft.startDate,
      deadline: draft.deadline || undefined,
    };
    if (draft.type === "frequency") goal.weeklyFrequency = toNumber(draft.weeklyFrequency);
    if (draft.type === "monthly") goal.monthlyCount = toNumber(draft.monthlyCount);
    if (draft.type === "weight") {
      goal.targetWeight = toNumber(draft.targetWeight);
      if (draft.initialWeight) goal.initialWeight = toNumber(draft.initialWeight);
    }
    if (draft.type === "strength") {
      goal.exercise = draft.exercise;
      goal.markType = draft.markType;
      goal.targetValue = toNumber(draft.targetValue);
      if (draft.markType === "reps") goal.repLoad = toNumber(draft.repLoad);
    }
    if (draft.type === "volume") {
      goal.volumeTarget = toNumber(draft.volumeTarget);
      goal.volumePeriod = draft.volumePeriod || undefined;
    }
    if (draft.type === "custom") {
      goal.description = draft.description.trim() || undefined;
      goal.customValue = toNumber(draft.customValue);
      goal.customUnit = draft.customUnit.trim();
    }
    return goal;
  };

  const submit = () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit(buildGoal(initial?.id ?? newGoalId()));
  };

  const err = (key: string) =>
    errors[key] ? <p className="mt-1 text-xs font-semibold text-stadio-red">{errors[key]}</p> : null;

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stadio-gray">Tipo de objetivo</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {GOAL_TYPES.map((t) => {
            const Icon = t.icon;
            const active = draft.type === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => changeType(t.id)}
                aria-pressed={active}
                className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-stadio-red bg-stadio-red/5"
                    : "border-gray-100 hover:border-stadio-red/40 dark:border-white/10"
                }`}
              >
                <span className={`grid h-8 w-8 place-items-center rounded-lg ${active ? "bg-stadio-red text-white" : "bg-stadio-red/10 text-stadio-red"}`}>
                  <Icon size={16} />
                </span>
                <span className="text-xs font-bold text-stadio-black dark:text-white">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <Field label="Nombre del objetivo">
        <Input value={draft.name} onChange={(e) => set("name", e.target.value)} placeholder="Ej. Entrenar 4 días por semana" />
      </Field>
      {err("name")}

      {draft.type === "frequency" && (
        <>
          <Field label="Entrenamientos por semana">
            <Input type="number" min={1} max={7} inputMode="numeric" value={draft.weeklyFrequency} onChange={(e) => set("weeklyFrequency", e.target.value)} placeholder="4" />
          </Field>
          {err("weeklyFrequency")}
        </>
      )}

      {draft.type === "monthly" && (
        <>
          <Field label="Entrenamientos por mes">
            <Input type="number" min={1} max={31} inputMode="numeric" value={draft.monthlyCount} onChange={(e) => set("monthlyCount", e.target.value)} placeholder="12" />
          </Field>
          {err("monthlyCount")}
        </>
      )}

      {draft.type === "weight" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Field label="Peso objetivo (kg)">
              <Input type="number" step="0.01" min={0} inputMode="decimal" value={draft.targetWeight} onChange={(e) => set("targetWeight", e.target.value)} placeholder="72" />
            </Field>
            {err("targetWeight")}
          </div>
          <div>
            <Field label="Peso inicial (kg, opcional)">
              <Input type="number" step="0.01" min={0} inputMode="decimal" value={draft.initialWeight} onChange={(e) => set("initialWeight", e.target.value)} placeholder="80" />
            </Field>
            {err("initialWeight")}
          </div>
        </div>
      )}

      {draft.type === "strength" && (
        <div className="space-y-3">
          <Field label="Ejercicio">
            <Select value={draft.exercise} onChange={(e) => set("exercise", e.target.value)}>
              <option value="">Selecciona un ejercicio…</option>
              {PROGRESS_EXERCISES.map((ex) => (
                <option key={ex} value={ex}>{ex}</option>
              ))}
            </Select>
          </Field>
          {err("exercise")}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tipo de marca">
              <Select value={draft.markType} onChange={(e) => set("markType", e.target.value as StrengthMarkType)}>
                <option value="load">Carga máxima (kg)</option>
                <option value="reps">Repeticiones con una carga</option>
              </Select>
            </Field>
            <div>
              <Field label={draft.markType === "reps" ? "Repeticiones objetivo" : "Carga objetivo (kg)"}>
                <Input type="number" min={0} inputMode="numeric" value={draft.targetValue} onChange={(e) => set("targetValue", e.target.value)} placeholder={draft.markType === "reps" ? "12" : "90"} />
              </Field>
              {err("targetValue")}
            </div>
          </div>
          {draft.markType === "reps" && (
            <div>
              <Field label="Carga de referencia (kg)">
                <Input type="number" min={0} inputMode="decimal" value={draft.repLoad} onChange={(e) => set("repLoad", e.target.value)} placeholder="60" />
              </Field>
              {err("repLoad")}
            </div>
          )}
        </div>
      )}

      {draft.type === "volume" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Field label="Volumen objetivo (kg)">
              <Input type="number" min={0} inputMode="numeric" value={draft.volumeTarget} onChange={(e) => set("volumeTarget", e.target.value)} placeholder="20000" />
            </Field>
            {err("volumeTarget")}
          </div>
          <div>
            <Field label="Periodo de referencia">
              <Select value={draft.volumePeriod} onChange={(e) => set("volumePeriod", e.target.value as VolumePeriod | "")}>
                <option value="">Selecciona el periodo…</option>
                <option value="week">Semanal</option>
                <option value="month">Mensual</option>
              </Select>
            </Field>
            {err("volumePeriod")}
          </div>
        </div>
      )}

      {draft.type === "custom" && (
        <div className="space-y-3">
          <div>
            <Field label="Descripción (opcional)">
              <Textarea value={draft.description} onChange={(e) => set("description", e.target.value)} placeholder="Detalles del objetivo" rows={2} />
            </Field>
            {err("description")}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Field label="Valor objetivo">
                <Input type="number" min={0} step="any" inputMode="decimal" value={draft.customValue} onChange={(e) => set("customValue", e.target.value)} placeholder="10" />
              </Field>
              {err("customValue")}
            </div>
            <div>
              <Field label="Unidad o forma de medición">
                <Input value={draft.customUnit} onChange={(e) => set("customUnit", e.target.value)} placeholder="Ej. sesiones, km, minutos" />
              </Field>
              {err("customUnit")}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Field label="Fecha de inicio">
            <Input type="date" value={draft.startDate} onChange={(e) => set("startDate", e.target.value)} />
          </Field>
          {err("startDate")}
        </div>
        <div>
          <Field label="Fecha límite (opcional)">
            <Input type="date" value={draft.deadline} onChange={(e) => set("deadline", e.target.value)} />
          </Field>
          {err("deadline")}
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 dark:border-white/10 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={onCancel}>Cancelar</Button>
        <Button onClick={submit}>{initial ? "Guardar cambios" : "Crear objetivo"}</Button>
      </div>
    </div>
  );
}
