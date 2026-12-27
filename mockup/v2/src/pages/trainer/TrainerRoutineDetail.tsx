import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarPlus, Copy, Dumbbell, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { BackButton } from "../../components/BackButton";
import { Confirmation } from "../../components/Confirmation";
import { ErrorState } from "../../components/EmptyState";
import { AssignRoutineModal } from "../../components/AssignRoutineModal";
import { clients } from "../../data/users";
import { getAssignedTrainerId } from "../../features/trainer/personalTrainer";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import {
  addTrainerRoutine,
  deleteTrainerRoutine,
  getTrainerRoutine,
} from "../../features/routines/trainerRoutines";
import { getLocalCatalog } from "../../features/exercises/exerciseApi";
import { EXERCISE_REFS } from "../../features/exercises/exerciseRefs";
import { formatWeight, usePreferences } from "../../features/settings/preferences";
import { useToast } from "../../hooks/useToast";
import type { RoutineExercise } from "../../types";

let duplicateCounter = 0;

/** Resuelve foto e id de catálogo de un ejercicio de la rutina. */
function resolveExercise(ex: RoutineExercise): { catalogId?: string; image?: string } {
  const catalog = getLocalCatalog();
  const byId = catalog.find((c) => c.id === ex.exerciseId || c.id === ex.id);
  if (byId) return { catalogId: byId.id, image: byId.thumbnails?.male ?? byId.thumbnails?.female };
  const ref = EXERCISE_REFS[ex.name];
  return { catalogId: ref?.catalogId, image: ref?.image };
}

export function TrainerRoutineDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const prefs = usePreferences();
  const { trainerEmployeeId } = useAuth();
  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;

  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  const routine = id ? getTrainerRoutine(id) : undefined;
  const myClients = clients.filter((c) => getAssignedTrainerId(c.id) === currentTrainerId);

  if (!routine) {
    return (
      <div className="space-y-5">
        <BackButton />
        <Card>
          <CardBody>
            <ErrorState title="Rutina no encontrada" message="Vuelve a la biblioteca y elige otra rutina." />
          </CardBody>
        </Card>
      </div>
    );
  }

  const totalSets = routine.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const duplicate = () => {
    duplicateCounter += 1;
    const copy = {
      ...routine,
      id: `tr-dup-${routine.id}-${duplicateCounter}`,
      name: `${routine.name} (copia)`,
      exercises: routine.exercises.map((ex) => ({ ...ex, sets: ex.sets.map((s) => ({ ...s })) })),
    };
    addTrainerRoutine(copy);
    setMenuOpen(false);
    notify("Rutina duplicada");
    navigate(`/trainer/workouts/${copy.id}`);
  };

  const confirmDelete = () => {
    deleteTrainerRoutine(routine.id);
    setDeleteOpen(false);
    notify(`Rutina ${routine.name} eliminada`, "info");
    navigate("/trainer/workouts");
  };

  return (
    <div className="space-y-5">
      <BackButton label="Volver a la biblioteca" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            {routine.name}
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            {routine.goal} · {routine.frequency} · {routine.exercises.length} ejercicios
          </p>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Más opciones"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="rounded-lg p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
          >
            <MoreVertical size={20} />
          </button>

          {menuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden />
              <div
                role="menu"
                className="absolute right-0 z-20 mt-1 w-52 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-stadio-gray-dark"
              >
                <button
                  role="menuitem"
                  onClick={() => navigate(`/trainer/workouts/new?edit=${routine.id}`)}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold text-stadio-black hover:bg-stadio-gray-light dark:text-white dark:hover:bg-white/10"
                >
                  <Pencil size={15} /> Editar rutina
                </button>
                <button
                  role="menuitem"
                  onClick={duplicate}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold text-stadio-black hover:bg-stadio-gray-light dark:text-white dark:hover:bg-white/10"
                >
                  <Copy size={15} /> Duplicar rutina
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 size={15} /> Borrar rutina
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <Button size="lg" className="w-full sm:w-auto" onClick={() => setAssignOpen(true)}>
        <CalendarPlus size={18} /> ASIGNAR A CLIENTE
      </Button>

      <Card>
        <CardHeader title="EJERCICIOS" subtitle={`${routine.exercises.length} ejercicios · ${totalSets} series`} />
        <CardBody className="space-y-5">
          {routine.exercises.map((ex) => {
            const { catalogId, image } = resolveExercise(ex);
            return (
              <div key={ex.id} className="flex gap-3">
                {image ? (
                  <img
                    src={image}
                    alt={ex.name}
                    loading="lazy"
                    className="h-16 w-16 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-stadio-gray-light text-stadio-gray dark:bg-white/10">
                    <Dumbbell size={20} />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  {catalogId ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/trainer/exercises/${catalogId}`)}
                      className="text-left font-bold text-stadio-black hover:text-stadio-red dark:text-white dark:hover:text-red-300"
                    >
                      {ex.name}
                    </button>
                  ) : (
                    <p className="font-bold text-stadio-black dark:text-white">{ex.name}</p>
                  )}

                  {ex.notes && (
                    <p className="mt-0.5 text-xs italic text-stadio-gray dark:text-white/50">{ex.notes}</p>
                  )}

                  <div className="mt-2 overflow-hidden rounded-xl border border-gray-100 dark:border-white/10">
                    <div className="grid grid-cols-3 bg-stadio-gray-light/60 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-stadio-gray dark:bg-white/5">
                      <span>Serie</span>
                      <span className="text-center">Peso</span>
                      <span className="text-right">Reps</span>
                    </div>
                    {ex.sets.map((s, i) => (
                      <div
                        key={s.id}
                        className={`grid grid-cols-3 items-center px-3 py-2 text-sm ${
                          i > 0 ? "border-t border-gray-100 dark:border-white/10" : ""
                        }`}
                      >
                        <span className="font-bold text-stadio-red">{i + 1}</span>
                        <span className="text-center font-bold text-stadio-black dark:text-white">
                          {s.weight ? formatWeight(Number(s.weight), prefs) : "—"}
                        </span>
                        <span className="text-right font-semibold text-stadio-gray-dark dark:text-white/70">
                          {s.reps || "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      <AssignRoutineModal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        clients={myClients.map((c) => ({ id: c.id, name: c.name }))}
        routines={[{ id: routine.id, name: routine.name }]}
        presetRoutineId={routine.id}
        onAssigned={() => notify("Rutina asignada")}
      />

      <Confirmation
        open={deleteOpen}
        title="Borrar rutina"
        message={`¿Seguro que quieres eliminar la rutina "${routine.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="BORRAR"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
