import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Clock, Dumbbell, Flame, Layers, TrendingUp } from "lucide-react";
import { Card, CardHeader, CardBody } from "./Card";
import { Button } from "./Button";
import { formatVolume, formatWeight, usePreferences } from "../features/settings/preferences";
import {
  getAllFinishedTrainings,
  type FinishedExercise,
  type FinishedTraining,
} from "../features/training/trainingHistory";

const MONTHS_SHORT = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const PAGE = 6;

function dateLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

/** Fusiona bíceps y tríceps en "Brazos" para el reparto por partes del cuerpo. */
function groupLabel(bodyPart?: string): string {
  if (!bodyPart) return "Otros";
  if (bodyPart === "Bíceps" || bodyPart === "Tríceps") return "Brazos";
  return bodyPart;
}

interface BodyPartShare {
  group: string;
  pct: number;
}

function distribution(exercises: FinishedExercise[]): BodyPartShare[] {
  const map = new Map<string, number>();
  for (const e of exercises) {
    const group = groupLabel(e.bodyPart);
    map.set(group, (map.get(group) ?? 0) + e.sets);
  }
  const total = [...map.values()].reduce((a, b) => a + b, 0) || 1;
  return [...map.entries()]
    .map(([group, sets]) => ({ group, pct: Math.round((sets / total) * 100) }))
    .sort((a, b) => b.pct - a.pct);
}

function ExerciseThumb({ exercise, size = "h-10 w-10" }: { exercise: FinishedExercise; size?: string }) {
  if (exercise.image) {
    return (
      <img
        src={exercise.image}
        alt={exercise.name}
        loading="lazy"
        className={`${size} shrink-0 rounded-lg object-cover`}
      />
    );
  }
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-lg bg-stadio-gray-light text-stadio-gray dark:bg-white/10`}>
      <Dumbbell size={16} />
    </span>
  );
}

function WorkoutItem({
  workout,
  expanded,
  onToggle,
  exerciseBasePath = "/client/exercises",
  showExerciseLinks = true,
}: {
  workout: FinishedTraining;
  expanded: boolean;
  onToggle: () => void;
  exerciseBasePath?: string;
  showExerciseLinks?: boolean;
}) {
  const navigate = useNavigate();
  const prefs = usePreferences();
  const totalSets = workout.exercises.reduce((acc, e) => acc + e.sets, 0);
  const shares = distribution(workout.exercises);

  const openExercise = (catalogId?: string) => {
    if (showExerciseLinks && catalogId) navigate(`${exerciseBasePath}/${catalogId}`);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10">
      <button type="button" onClick={onToggle} className="w-full p-4 pb-3 text-left">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-bold text-stadio-black dark:text-white">{workout.routine}</p>
            <p className="text-xs text-stadio-gray dark:text-white/50">{dateLabel(workout.date)}</p>
            {workout.trainerName && (
              <p className="mt-0.5 text-[11px] font-semibold text-stadio-red">
                Registrado por {workout.trainerName}
              </p>
            )}
          </div>
          <ChevronDown
            size={18}
            className={`mt-0.5 shrink-0 text-stadio-gray transition-transform ${expanded ? "rotate-180" : ""}`}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
          <span className="inline-flex items-center gap-1.5">
            <Clock size={14} className="text-stadio-red" /> {workout.duration} min
          </span>
          <span className="inline-flex items-center gap-1.5">
            <TrendingUp size={14} className="text-stadio-red" /> {formatVolume(workout.volume, prefs)}
          </span>
          {expanded && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <Layers size={14} className="text-stadio-red" /> {totalSets} series
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame size={14} className="text-stadio-red" /> {workout.calories.toLocaleString("es-ES")} kcal
              </span>
            </>
          )}
        </div>

      </button>

      <div className="flex gap-3 px-4 pb-4">
        {workout.exercises.slice(0, 3).map((e) => (
          <button
            key={e.name}
            type="button"
            onClick={() => openExercise(e.catalogId)}
            disabled={!showExerciseLinks || !e.catalogId}
            className="group flex min-w-0 flex-1 flex-col items-center gap-1 disabled:cursor-default"
          >
            <ExerciseThumb exercise={e} size="h-12 w-12" />
            <span className="w-full truncate text-center text-[10px] font-semibold text-stadio-gray-dark group-hover:text-stadio-red dark:text-white/60 dark:group-hover:text-red-300">
              {e.name}
            </span>
          </button>
        ))}
      </div>

      {expanded && (
        <div className="space-y-5 border-t border-gray-100 p-4 dark:border-white/10">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-stadio-gray">Reparto por partes del cuerpo</p>
            <div className="space-y-2">
              {shares.map((s) => (
                <div key={s.group} className="flex items-center gap-3">
                  <span className="w-20 shrink-0 text-xs font-semibold text-stadio-gray-dark dark:text-white/70">
                    {s.group}
                  </span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                    <span className="block h-full rounded-full bg-stadio-red" style={{ width: `${s.pct}%` }} />
                  </span>
                  <span className="w-10 shrink-0 text-right text-xs font-bold text-stadio-black dark:text-white">
                    {s.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Ejercicios</p>
            {workout.exercises.map((e) => (
              <div key={e.name} className="flex gap-3">
                <ExerciseThumb exercise={e} size="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => openExercise(e.catalogId)}
                    disabled={!showExerciseLinks || !e.catalogId}
                    className="text-left font-bold text-stadio-black hover:text-stadio-red disabled:cursor-default dark:text-white dark:hover:text-red-300"
                  >
                    {e.name}
                  </button>
                  {e.notes && (
                    <p className="mt-0.5 text-xs italic text-stadio-gray dark:text-white/50">{e.notes}</p>
                  )}
                  <div className="mt-2 overflow-hidden rounded-xl border border-gray-100 dark:border-white/10">
                    <div className="grid grid-cols-3 bg-stadio-gray-light/60 px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-stadio-gray dark:bg-white/5">
                      <span>Serie</span>
                      <span className="text-center">Peso</span>
                      <span className="text-right">Reps</span>
                    </div>
                    {(
                      e.setDetails && e.setDetails.length > 0
                        ? e.setDetails
                        : Array.from({ length: e.sets }, () => ({
                            weight: e.weight,
                            reps: e.reps,
                          }))
                    ).map((set, i) => (
                      <div
                        key={i}
                        className={`grid grid-cols-3 items-center px-3 py-2.5 ${
                          i > 0 ? "border-t border-gray-100 dark:border-white/10" : ""
                        }`}
                      >
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-sm font-bold text-stadio-red">
                          {i + 1}
                        </span>
                        <span className="text-center text-base font-bold text-stadio-black dark:text-white">
                          {set.weight > 0 ? formatWeight(Number(set.weight), prefs) : "—"}
                        </span>
                        <span className="text-right text-base font-semibold text-stadio-gray-dark dark:text-white/70">
                          {set.reps}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ClientWorkoutHistory({
  workouts: provided,
  title = "MIS ENTRENAMIENTOS FINALIZADOS",
  exerciseBasePath = "/client/exercises",
  showExerciseLinks = true,
}: {
  workouts?: FinishedTraining[];
  title?: string;
  exerciseBasePath?: string;
  showExerciseLinks?: boolean;
} = {}) {
  const workouts = useMemo(() => {
    const base = provided ?? getAllFinishedTrainings();
    return [...base].sort((a, b) => b.date.localeCompare(a.date));
  }, [provided]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE);

  const shown = workouts.slice(0, visible);

  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={`${workouts.length} ${workouts.length === 1 ? "entrenamiento" : "entrenamientos"}`}
      />
      <CardBody className="space-y-3">
        {shown.map((w) => (
          <WorkoutItem
            key={w.id}
            workout={w}
            expanded={expanded === w.id}
            onToggle={() => setExpanded((cur) => (cur === w.id ? null : w.id))}
            exerciseBasePath={exerciseBasePath}
            showExerciseLinks={showExerciseLinks}
          />
        ))}

        {visible < workouts.length && (
          <Button variant="secondary" className="w-full" onClick={() => setVisible((v) => v + PAGE)}>
            Ver más entrenamientos
          </Button>
        )}
      </CardBody>
    </Card>
  );
}

/** Tarjeta de detalle con el mismo diseño que un entrenamiento finalizado del cliente. */
export function ClientWorkoutDetail({
  workout,
  exerciseBasePath = "/client/exercises",
}: {
  workout: FinishedTraining;
  exerciseBasePath?: string;
}) {
  const [expanded, setExpanded] = useState(true);
  return (
    <WorkoutItem
      workout={workout}
      expanded={expanded}
      onToggle={() => setExpanded((value) => !value)}
      exerciseBasePath={exerciseBasePath}
    />
  );
}
