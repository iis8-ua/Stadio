import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, ChevronRight, Dumbbell, Plus, Play } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { getClientRoutines } from "../../features/routines/clientRoutines";
import { getClientAssignedRoutine, setSelectedRoutineId } from "../../features/routines/activeRoutine";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import type { Workout } from "../../types";

interface RoutineBlock {
  routine: Workout;
  assigned?: string;
}

export function ClientTraining() {
  const navigate = useNavigate();
  const client = useCurrentClient();

  const assigned = getClientAssignedRoutine(client.id);
  const own = getClientRoutines();

  const blocks: RoutineBlock[] = [
    ...(assigned ? [{ routine: assigned.routine, assigned: assigned.date }] : []),
    ...own.map((routine) => ({ routine })),
  ];

  const start = (id: string) => {
    setSelectedRoutineId(id);
    navigate("/client/training/workout");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Mis rutinas</h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Tu planificación y también puedes crear tus propias rutinas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate("/client/training/new")}>
            <Plus size={16} /> CREAR MI RUTINA
          </Button>
        </div>
      </div>

      {blocks.length === 0 ? (
        <Card>
          <CardBody>
            <p className="py-8 text-center text-sm text-stadio-gray dark:text-white/50">
              Todavía no tienes rutinas. Crea la primera con “Crear mi rutina”.
            </p>
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {blocks.map(({ routine, assigned: assignedDate }) => (
            <div
              key={routine.id}
              className="flex flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-colors hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
            >
              <button
                type="button"
                onClick={() => navigate(`/client/training/routine/${routine.id}`)}
                className="flex-1 text-left"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-base font-bold text-stadio-black dark:text-white">{routine.name}</p>
                  {assignedDate ? (
                    <Badge variant="info" dot>Asignada</Badge>
                  ) : (
                    <ChevronRight size={18} className="mt-0.5 shrink-0 text-stadio-gray" />
                  )}
                </div>

                <ul className="mt-3 space-y-1">
                  {routine.exercises.slice(0, 3).map((ex) => (
                    <li key={ex.id} className="flex items-center gap-1.5 text-xs text-stadio-gray-dark dark:text-white/60">
                      <Dumbbell size={12} className="shrink-0 text-stadio-red" />
                      <span className="truncate">{ex.name}</span>
                    </li>
                  ))}
                  {routine.exercises.length > 3 && (
                    <li className="pl-4 text-[11px] text-stadio-gray dark:text-white/40">
                      +{routine.exercises.length - 3} más
                    </li>
                  )}
                </ul>
              </button>

              <Button className="mt-4 w-full" onClick={() => start(routine.id)}>
                <Play size={16} /> EMPEZAR ENTRENAMIENTO
              </Button>
            </div>
          ))}
        </div>
      )}

      <div>
        <h2 className="text-lg font-extrabold text-stadio-black dark:text-white">
          Servicios
        </h2>
        <p className="mt-0.5 text-sm text-stadio-gray dark:text-white/50">
          Reserva una sesión con entrenador personal o solicita un check-up.
        </p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <button
            type="button"
            onClick={() => navigate("/client/training/personal")}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm transition-colors hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
                <Dumbbell size={21} />
              </span>
              <div>
                <p className="text-base font-extrabold text-stadio-black dark:text-white">
                  Entrenamiento personal
                </p>
                <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                  Sesiones de 60 minutos con un entrenador personal.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stadio-red group-hover:underline">
              RESERVAR <ArrowRight size={14} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate("/client/training/checkup")}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-gray-100 bg-white p-5 text-left shadow-sm transition-colors hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
          >
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
                <Activity size={21} />
              </span>
              <div>
                <p className="text-base font-extrabold text-stadio-black dark:text-white">
                  Check-up
                </p>
                <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                  Valoración Technogym de 30 minutos.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-stadio-red group-hover:underline">
              RESERVAR <ArrowRight size={14} />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
