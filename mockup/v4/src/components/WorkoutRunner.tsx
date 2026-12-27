import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Circle,
  Clock,
  Dumbbell,
  Pause,
  Pencil,
  Plus,
  Sparkles,
  Timer,
  Trophy,
  Zap,
} from "lucide-react";
import { Card, CardBody } from "./Card";
import { Button } from "./Button";
import { SetsEditor } from "./SetsEditor";
import { Modal } from "./Modal";
import { ChatPanel } from "./ChatPanel";
import { ExerciseDetailBody } from "./ExerciseDetailBody";
import { ExerciseLibraryPicker } from "./ExerciseLibraryPicker";
import { getLocalCatalog } from "../features/exercises/exerciseApi";
import { EXERCISE_REFS } from "../features/exercises/exerciseRefs";
import { getBotReply } from "../features/chat/chatbotEngine";
import { addUserPoints, WORKOUT_POINTS } from "../features/community/userPoints";
import { formatVolume, usePreferences } from "../features/settings/preferences";
import {
  saveRecordedTraining,
  type RecordedTraining,
} from "../features/training/trainingLogs";
import type {
  CatalogExercise,
  Exercise,
  ExerciseSet,
  RoutineExercise,
  Workout,
} from "../types";
import { newSet } from "../utils/exerciseSets";

const CATALOG = getLocalCatalog();
let addedCounter = 0;

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

function workoutReply(text: string): string {
  const q = normalize(text);
  const found = CATALOG.find((c) => q.includes(normalize(c.name)));
  if (found) {
    const steps = (found.steps ?? [])
      .slice(0, 4)
      .map((s, i) => `${i + 1}. ${s}`)
      .join("\n");
    const cues = (found.formCues ?? [])
      .slice(0, 2)
      .map((v) => `• ${v}`)
      .join("\n");
    return `${found.name}\n${found.shortDescription ?? ""}${steps ? `\n\n${steps}` : ""}${
      cues ? `\n\nConsejos:\n${cues}` : ""
    }`;
  }
  if (q.includes("descans")) {
    return "El descanso depende del objetivo: 60–90 s en ejercicios de aislamiento y 120–180 s en los compuestos pesados.";
  }
  if (q.includes("calent")) {
    return "Antes de las series de trabajo haz 5–10 min de movilidad y 1–2 series ligeras de aproximación.";
  }
  if (q.includes("serie")) {
    return "Una referencia habitual: 3–4 series por ejercicio, dejando 1–2 repeticiones en reserva (RIR 1–2).";
  }
  if (q.includes("estir") || q.includes("movilidad")) {
    return "Termina con 5–10 min de estiramientos suaves y movilidad para bajar pulsaciones.";
  }
  return getBotReply(text);
}

function imageOf(exerciseId: string, name: string): string | undefined {
  const catalogId = CATALOG.some((x) => x.id === exerciseId)
    ? exerciseId
    : EXERCISE_REFS[name]?.catalogId;
  return CATALOG.find((x) => x.id === catalogId)?.gif;
}

function catalogOf(ex: RoutineExercise): CatalogExercise | null {
  return CATALOG.find((c) => c.id === (ex.exerciseId ?? ex.id)) ?? null;
}

function formatElapsed(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

interface WorkoutRunnerProps {
  routine: Workout;
  mode: "client" | "trainer";
  clientId: string;
  clientName: string;
  trainerId?: string;
  trainerName?: string;
  isPtClient?: boolean;
  onExit: () => void;
  onSaved?: (training: RecordedTraining) => void;
}

export function WorkoutRunner({
  routine,
  mode,
  clientId,
  clientName,
  trainerId,
  trainerName,
  isPtClient = false,
  onExit,
  onSaved,
}: WorkoutRunnerProps) {
  const prefs = usePreferences();

  const [setsByExercise, setSetsByExercise] = useState<ExerciseSet[][]>(() =>
    routine.exercises.map((ex) => ex.sets.map((s) => ({ ...s })))
  );
  const [completedSets, setCompletedSets] = useState<string[]>([]);
  const [completed, setCompleted] = useState(false);
  const [savedTraining, setSavedTraining] = useState<RecordedTraining | null>(null);
  const [saveError, setSaveError] = useState("");
  const [timer, setTimer] = useState(90);
  const [resting, setResting] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [detailExercise, setDetailExercise] = useState<CatalogExercise | null>(null);
  const [sessionExercises, setSessionExercises] = useState<RoutineExercise[]>(() =>
    routine.exercises.map((ex) => ({ ...ex }))
  );
  const [addOpen, setAddOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [awarded, setAwarded] = useState(false);
  const [notes, setNotes] = useState<string[]>(() =>
    routine.exercises.map((ex) => ex.notes ?? "")
  );
  const [noteEditing, setNoteEditing] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    if (completed) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [completed]);

  useEffect(() => {
    if (!resting || timer <= 0) return;
    const id = setTimeout(() => setTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearTimeout(id);
  }, [resting, timer]);

  const completedVolume = useMemo(() => {
    let volume = 0;
    for (const key of completedSets) {
      const [indexStr, setId] = key.split(":");
      const set = setsByExercise[Number(indexStr)]?.find((s) => s.id === setId);
      if (set) volume += (Number(set.weight) || 0) * (parseInt(set.reps, 10) || 0);
    }
    return volume;
  }, [completedSets, setsByExercise]);

  const startRest = (seconds?: string) => {
    const secs = parseInt(seconds ?? "", 10);
    setTimer(Number.isFinite(secs) && secs > 0 ? secs : 90);
    setResting(true);
  };

  const updateSet = (
    exIndex: number,
    setId: string,
    field: keyof ExerciseSet,
    value: string
  ) => {
    setSetsByExercise((all) =>
      all.map((ex, i) =>
        i === exIndex
          ? ex.map((s) => (s.id === setId ? { ...s, [field]: value } : s))
          : ex
      )
    );
  };

  const addSet = (exIndex: number) => {
    setSetsByExercise((all) =>
      all.map((ex, i) => (i === exIndex ? [...ex, newSet()] : ex))
    );
  };

  const removeSet = (exIndex: number, setId: string) => {
    setSetsByExercise((all) =>
      all.map((ex, i) => (i === exIndex ? ex.filter((s) => s.id !== setId) : ex))
    );
    setCompletedSets((c) => c.filter((k) => k !== `${exIndex}:${setId}`));
  };

  const toggleSet = (exIndex: number, setId: string, restSeconds: string) => {
    const key = `${exIndex}:${setId}`;
    const done = completedSets.includes(key);
    setCompletedSets((c) =>
      done ? c.filter((k) => k !== key) : [...c, key]
    );
    if (!done) startRest(restSeconds);
  };

  const leaveClientWorkout = () => {
    if (!isPtClient && !awarded) {
      addUserPoints(WORKOUT_POINTS);
      setAwarded(true);
    }
    onExit();
  };

  const openNote = (exIndex: number) => {
    setNoteEditing(exIndex);
    setNoteDraft(notes[exIndex] ?? "");
  };

  const saveNote = () => {
    if (noteEditing === null) return;
    setNotes((all) =>
      all.map((n, i) => (i === noteEditing ? noteDraft.trim() : n))
    );
    setNoteEditing(null);
  };

  const addExercise = (ex: Exercise) => {
    addedCounter += 1;
    const first = newSet();
    const entry: RoutineExercise = {
      id: `${ex.id}-a${addedCounter}`,
      exerciseId: ex.id,
      name: ex.name,
      muscle: ex.muscle,
      sets: [first],
    };
    setSessionExercises((list) => [...list, entry]);
    setSetsByExercise((all) => [...all, [first]]);
    setNotes((all) => [...all, ""]);
    setAddOpen(false);
  };

  const finishWorkout = () => {
    setSaveError("");
    if (mode === "trainer") {
      const exercises = sessionExercises.map((ex, index) => {
        const catalog = catalogOf(ex);
        return {
          exerciseId: ex.exerciseId ?? ex.id,
          ...(catalog ? { catalogId: catalog.id } : {}),
          name: ex.name,
          muscle: ex.muscle,
          notes: notes[index],
          setDetails: (setsByExercise[index] ?? []).map((set) => ({
            weight: Number(set.weight) || 0,
            reps: parseInt(set.reps, 10) || 0,
          })),
        };
      });
      const result = saveRecordedTraining({
        clientId,
        trainerId: trainerId ?? "",
        trainerName,
        routineId: routine.id,
        routineName: routine.name,
        goal: routine.goal,
        durationMinutes: Math.max(1, Math.ceil(elapsed / 60)),
        exercises,
      });
      if (!result.ok) {
        setSaveError(result.message);
        return;
      }
      setSavedTraining(result.training);
      setCompleted(true);
      onSaved?.(result.training);
      return;
    }
    setCompleted(true);
  };

  if (completed) {
    if (mode === "trainer") {
      return (
        <div className="mx-auto max-w-md space-y-5">
          <Card>
            <CardBody className="flex flex-col items-center py-10 text-center">
              <div className="grid h-20 w-20 place-items-center rounded-3xl bg-stadio-green-bg dark:bg-green-950/50">
                <Trophy size={40} className="text-stadio-green" />
              </div>
              <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Entrenamiento registrado
              </h1>
              <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
                {routine.name} guardado para {clientName}.
              </p>
              <div className="mt-6 grid w-full grid-cols-2 gap-3">
                <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                  <Dumbbell size={20} className="text-stadio-red" />
                  <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                    {savedTraining?.exercises.length ?? sessionExercises.length}
                  </p>
                  <p className="text-xs text-stadio-gray">ejercicios</p>
                </div>
                <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                  <Award size={20} className="text-stadio-red" />
                  <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                    {formatVolume(savedTraining?.volume ?? completedVolume, prefs)}
                  </p>
                  <p className="text-xs text-stadio-gray">volumen</p>
                </div>
                <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                  <Clock size={20} className="text-stadio-red" />
                  <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                    {savedTraining?.duration ?? Math.max(1, Math.ceil(elapsed / 60))} min
                  </p>
                  <p className="text-xs text-stadio-gray">duración</p>
                </div>
                <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                  <Circle size={20} className="text-stadio-red" />
                  <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                    {savedTraining?.trainerName ?? trainerName}
                  </p>
                  <p className="text-xs text-stadio-gray">registrado por</p>
                </div>
              </div>
              <Button size="lg" className="mt-6 w-full" onClick={onExit}>
                VOLVER AL CLIENTE
              </Button>
            </CardBody>
          </Card>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-md space-y-5">
        <Card>
          <CardBody className="flex flex-col items-center py-10 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-3xl bg-stadio-green-bg dark:bg-green-950/50">
              <Trophy size={40} className="text-stadio-green" />
            </div>
            <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              ¡Entrenamiento completado! 💪
            </h1>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
              Gran sesión de {routine.name}. Sigue así, {clientName}.
            </p>
            {isPtClient && (
              <p className="mt-3 rounded-xl border border-gray-100 bg-stadio-gray-light/60 px-3 py-2 text-xs text-stadio-gray-dark dark:border-white/10 dark:bg-white/5 dark:text-white/60">
                Tu entrenador personal es quien registra los entrenamientos y pesos en tu
                historial.
              </p>
            )}
            <div className="mt-6 grid w-full grid-cols-2 gap-3">
              <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                <Dumbbell size={20} className="text-stadio-red" />
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                  {sessionExercises.length}
                </p>
                <p className="text-xs text-stadio-gray">ejercicios</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                <Circle size={20} className="text-stadio-red" />
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                  {completedSets.length}
                </p>
                <p className="text-xs text-stadio-gray">series</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                <Clock size={20} className="text-stadio-red" />
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                  {formatElapsed(elapsed)}
                </p>
                <p className="text-xs text-stadio-gray">duración</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                <Award size={20} className="text-stadio-red" />
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                  {formatVolume(completedVolume, prefs)}
                </p>
                <p className="text-xs text-stadio-gray">volumen</p>
              </div>
            </div>

            {!isPtClient && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-stadio-red/10 px-4 py-2.5">
                <Zap size={18} className="text-stadio-red" />
                <span className="text-lg font-extrabold text-stadio-black dark:text-white">
                  +{WORKOUT_POINTS}
                </span>
                <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                  puntos para tu nivel
                </span>
              </div>
            )}

            <Button size="lg" className="mt-6 w-full" onClick={leaveClientWorkout}>
              VOLVER A MIS RUTINAS
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  const coachSuggestions = [
    ...sessionExercises.slice(0, 3).map((ex) => `¿Cómo hago ${ex.name}?`),
    "¿Cuánto descanso entre series?",
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="text-sm font-semibold text-stadio-gray-dark hover:text-stadio-red dark:text-white/60"
        >
          ← {mode === "trainer" ? `Volver a ${clientName}` : "Salir del entrenamiento"}
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            aria-label="Asistente IA"
            title="Asistente IA"
            className="inline-flex items-center justify-center rounded-lg bg-stadio-red p-2 text-white transition-colors hover:bg-red-700"
          >
            <Sparkles size={16} />
          </button>
        </div>
      </div>

      {mode === "trainer" && (
        <div className="rounded-xl border border-stadio-red/20 bg-stadio-red/5 px-3.5 py-2.5 text-xs font-semibold text-stadio-red dark:bg-stadio-red/10">
          Registrando entrenamiento de {clientName}
          {trainerName ? ` · ${trainerName}` : ""}
        </div>
      )}
      {mode === "client" && isPtClient && (
        <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/60 px-3.5 py-2.5 text-xs text-stadio-gray-dark dark:border-white/10 dark:bg-white/5 dark:text-white/60">
          Tienes entrenador personal: es él quien registra tus entrenamientos y pesos en tu
          historial.
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stadio-gray">
            Duración
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-stadio-black dark:text-white">
            {formatElapsed(elapsed)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stadio-gray">
            Volumen
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-stadio-black dark:text-white">
            {formatVolume(completedVolume, prefs)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-3 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stadio-gray">
            Series
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-stadio-black dark:text-white">
            {completedSets.length}
          </p>
        </div>
      </div>

      {resting && timer > 0 && (
        <Card>
          <CardBody className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
                <Timer size={20} />
              </span>
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  Descanso
                </p>
                <p className="text-2xl font-extrabold text-stadio-red">
                  {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setResting(false)}>
              <Pause size={16} /> Omitir
            </Button>
          </CardBody>
        </Card>
      )}

      {sessionExercises.map((ex, i) => {
        const exerciseImage = imageOf(ex.exerciseId ?? ex.id, ex.name);
        const sets = setsByExercise[i] ?? [];
        const catalogExercise = catalogOf(ex);
        return (
          <Card key={`${ex.id}-${i}`}>
            <CardBody>
              <div className="mb-3 flex items-center gap-3">
                {exerciseImage ? (
                  <img
                    src={exerciseImage}
                    alt={ex.name}
                    loading="lazy"
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-stadio-gray-light text-stadio-gray dark:bg-white/10">
                    <Dumbbell size={20} />
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => catalogExercise && setDetailExercise(catalogExercise)}
                  disabled={!catalogExercise}
                  className="min-w-0 text-left disabled:cursor-default"
                >
                  <p className="text-lg font-bold text-stadio-black hover:text-stadio-red disabled:hover:text-stadio-black dark:text-white dark:hover:text-red-300 dark:disabled:hover:text-white">
                    {ex.name}
                  </p>
                </button>
              </div>

              {noteEditing === i ? (
                <div className="mb-3 space-y-2">
                  <textarea
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Nota del ejercicio (sensaciones, técnica, etc.)"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-stadio-black placeholder:text-stadio-gray focus:outline-none focus:ring-2 focus:ring-red-500/40 dark:border-white/15 dark:bg-white/5 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={saveNote}>
                      GUARDAR NOTA
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setNoteEditing(null)}>
                      CANCELAR
                    </Button>
                  </div>
                </div>
              ) : notes[i] ? (
                <div className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-gray-100 p-2.5 dark:border-white/10">
                  <p className="text-xs italic text-stadio-gray dark:text-white/60">
                    {notes[i]}
                  </p>
                  <button
                    type="button"
                    onClick={() => openNote(i)}
                    aria-label="Editar nota"
                    className="shrink-0 rounded-lg p-1 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => openNote(i)}
                  className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-stadio-red hover:underline"
                >
                  <Plus size={14} /> Añadir nota
                </button>
              )}

              <SetsEditor
                sets={sets}
                onUpdate={(setId, field, value) => updateSet(i, setId, field, value)}
                onRemove={(setId) => removeSet(i, setId)}
                onAdd={() => addSet(i)}
                isDone={(idx) => completedSets.includes(`${i}:${sets[idx]?.id}`)}
                onToggle={(idx) => {
                  const s = sets[idx];
                  if (s) toggleSet(i, s.id, s.rest);
                }}
              />
            </CardBody>
          </Card>
        );
      })}

      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        onClick={() => setAddOpen(true)}
      >
        <Plus size={18} /> AÑADIR EJERCICIO
      </Button>

      {saveError && (
        <p className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
          {saveError}
        </p>
      )}

      <Button size="lg" className="w-full" onClick={finishWorkout}>
        {mode === "trainer" ? "FINALIZAR Y GUARDAR ENTRENAMIENTO" : "FINALIZAR ENTRENAMIENTO"}
      </Button>

      <Modal
        open={detailExercise !== null}
        onClose={() => setDetailExercise(null)}
        title={detailExercise?.name ?? ""}
      >
        {detailExercise ? (
          <ExerciseDetailBody exercise={detailExercise} />
        ) : (
          <p className="text-sm text-stadio-gray dark:text-white/50">
            No hay más información de este ejercicio en la biblioteca.
          </p>
        )}
      </Modal>

      <Modal
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        title="Asistente IA"
      >
        <ChatPanel
          reply={workoutReply}
          suggestions={coachSuggestions}
          initialMessage="Soy tu asistente de entrenamiento. Pregúntame por la técnica de un ejercicio o por dudas sobre series, descansos o calentamiento."
          className="h-[26rem]"
        />
      </Modal>

      <ExerciseLibraryPicker
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSelect={addExercise}
      />
    </div>
  );
}
