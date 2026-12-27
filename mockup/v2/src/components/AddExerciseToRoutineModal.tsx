import { useState } from "react";
import { Plus } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Field, Select } from "./Input";
import { SetsEditor } from "./SetsEditor";
import type { CatalogExercise, ExerciseSet, RoutineExercise } from "../types";
import { muscleGroupOf } from "../features/exercises/labels";
import {
  getActiveRoutine,
  getClientRoutines,
  updateClientRoutine,
} from "../features/routines/clientRoutines";
import { newSet } from "../utils/exerciseSets";
import { useToast } from "../hooks/useToast";

interface AddExerciseToRoutineModalProps {
  open: boolean;
  exercise: CatalogExercise | null;
  onClose: () => void;
}

function defaultSets(): ExerciseSet[] {
  return [newSet({ reps: "10", rest: "90" })];
}

let entryCounter = 0;

export function AddExerciseToRoutineModal({ open, exercise, onClose }: AddExerciseToRoutineModalProps) {
  const { notify } = useToast();
  const routines = getClientRoutines();
  const [routineId, setRoutineId] = useState(() => getActiveRoutine().id);
  const [sets, setSets] = useState<ExerciseSet[]>(defaultSets);

  const close = () => {
    setSets(defaultSets());
    onClose();
  };

  const add = () => {
    if (!exercise) return;
    const routine = routines.find((r) => r.id === routineId) ?? routines[0];
    if (!routine) {
      notify("No tienes rutinas disponibles", "warning");
      return;
    }
    if (sets.length === 0) {
      notify("Añade al menos una serie", "warning");
      return;
    }
    const entry: RoutineExercise = {
      id: `${exercise.id}-${++entryCounter}`,
      exerciseId: exercise.id,
      name: exercise.name,
      muscle: muscleGroupOf(exercise),
      sets,
    };
    updateClientRoutine(routine.id, { ...routine, exercises: [...routine.exercises, entry] });
    notify(`Añadido a "${routine.name}"`);
    close();
  };

  return (
    <Modal open={open} onClose={close} title="Añadir a rutina">
      {exercise && (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-bold text-stadio-black dark:text-white">{exercise.name}</p>
            <p className="text-xs text-stadio-gray dark:text-white/50">{muscleGroupOf(exercise)}</p>
          </div>

          <Field label="Rutina destino">
            <Select value={routineId} onChange={(e) => setRoutineId(e.target.value)}>
              {routines.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Field>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Series</p>
            <SetsEditor
              sets={sets}
              showRirRpe={false}
              onUpdate={(id, field, value) =>
                setSets((s) => s.map((x) => (x.id === id ? { ...x, [field]: value } : x)))
              }
              onRemove={(id) => setSets((s) => s.filter((x) => x.id !== id))}
              onAdd={() => setSets((s) => [...s, newSet({ reps: "10", rest: "90" })])}
            />
          </div>

          <Button className="w-full" onClick={add}>
            <Plus size={16} /> AÑADIR A LA RUTINA
          </Button>
        </div>
      )}
    </Modal>
  );
}
