import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Copy, Dumbbell, MoreVertical, Pencil, Play, Trash2 } from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { BackButton } from "../../components/BackButton";
import { Confirmation } from "../../components/Confirmation";
import { EmptyState, ErrorState } from "../../components/EmptyState";
import { getClientRoutines, addClientRoutine, deleteClientRoutine } from "../../features/routines/clientRoutines";
import { getClientAssignedRoutine, setSelectedRoutineId } from "../../features/routines/activeRoutine";
import { getWeeklyStats, type WeeklyStat } from "../../features/training/trainingHistory";
import { formatVolume, formatWeight, usePreferences } from "../../features/settings/preferences";
import { getLocalCatalog } from "../../features/exercises/exerciseApi";
import { EXERCISE_REFS } from "../../features/exercises/exerciseRefs";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useToast } from "../../hooks/useToast";
import type { RoutineExercise } from "../../types";

type Range = "3m" | "year" | "all";
type Metric = "duration" | "volume" | "workouts";

const RANGES: { id: Range; label: string; months: number | null }[] = [
  { id: "3m", label: "3 meses", months: 3 },
  { id: "year", label: "Año", months: 12 },
  { id: "all", label: "Todo el tiempo", months: null },
];

const METRICS: { id: Metric; label: string }[] = [
  { id: "duration", label: "Duración" },
  { id: "volume", label: "Volumen" },
  { id: "workouts", label: "Entrenamientos" },
];

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 11, fill: "#8a8a8a" };

let duplicateCounter = 0;

function metricValue(metric: Metric, w: WeeklyStat): number {
  if (metric === "duration") return w.hours;
  if (metric === "workouts") return w.workouts;
  return w.volume;
}

/** Resuelve GIF e id de catálogo de un ejercicio de la rutina. */
function resolveExercise(ex: RoutineExercise): { catalogId?: string; image?: string } {
  const catalog = getLocalCatalog();
  const ref = EXERCISE_REFS[ex.name];
  const byId =
    catalog.find((c) => c.id === ex.exerciseId || c.id === ex.id) ??
    (ref?.catalogId ? catalog.find((c) => c.id === ref.catalogId) : undefined);
  return { catalogId: byId?.id ?? ref?.catalogId, image: byId?.gif };
}

export function ClientRoutineDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const prefs = usePreferences();
  const client = useCurrentClient();

  const [range, setRange] = useState<Range>("3m");
  const [metric, setMetric] = useState<Metric>("duration");
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const own = getClientRoutines();
  const assigned = getClientAssignedRoutine(client.id);
  const routine = own.find((r) => r.id === id) ?? (assigned && assigned.routine.id === id ? assigned.routine : undefined);
  const isOwn = own.some((r) => r.id === id);

  const months = RANGES.find((r) => r.id === range)?.months ?? 3;
  const weeks = useMemo(
    () => (routine ? getWeeklyStats(months, routine.name) : []),
    [months, routine]
  );

  const data = weeks.map((w) => ({ label: w.label, value: metricValue(metric, w) }));

  if (!routine) {
    return (
      <div className="space-y-5">
        <BackButton />
        <Card>
          <CardBody>
            <ErrorState title="Rutina no encontrada" message="Vuelve a tus rutinas y elige otra." />
          </CardBody>
        </Card>
      </div>
    );
  }

  const totalSets = routine.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const start = () => {
    setSelectedRoutineId(routine.id);
    navigate("/client/training/workout");
  };

  const duplicate = () => {
    duplicateCounter += 1;
    const copy = {
      ...routine,
      id: `dup-${routine.id}-${duplicateCounter}`,
      name: `${routine.name} (copia)`,
      exercises: routine.exercises.map((ex) => ({ ...ex, sets: ex.sets.map((s) => ({ ...s })) })),
    };
    addClientRoutine(copy);
    setMenuOpen(false);
    notify("Rutina duplicada");
    navigate(`/client/training/routine/${copy.id}`);
  };

  const confirmDelete = () => {
    deleteClientRoutine(routine.id);
    setDeleteOpen(false);
    notify(`Rutina ${routine.name} eliminada`, "info");
    navigate("/client/training");
  };

  const formatValue = (v: number) =>
    metric === "duration" ? `${v} h` : metric === "volume" ? formatVolume(Number(v), prefs) : `${v}`;
  const tooltipName = metric === "duration" ? "Horas" : metric === "volume" ? "Volumen" : "Sesiones";

  return (
    <div className="space-y-5">
      <BackButton label="Volver a mis rutinas" />

      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-stadio-black dark:text-white">{routine.name}</h1>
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
                {isOwn && (
                  <button
                    role="menuitem"
                    onClick={() => navigate(`/client/training/new?edit=${routine.id}`)}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold text-stadio-black hover:bg-stadio-gray-light dark:text-white dark:hover:bg-white/10"
                  >
                    <Pencil size={15} /> Editar rutina
                  </button>
                )}
                <button
                  role="menuitem"
                  onClick={duplicate}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-semibold text-stadio-black hover:bg-stadio-gray-light dark:text-white dark:hover:bg-white/10"
                >
                  <Copy size={15} /> Duplicar rutina
                </button>
                {isOwn && (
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
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <Button size="lg" className="w-full sm:w-auto" onClick={start}>
        <Play size={18} /> COMENZAR RUTINA
      </Button>

      <Card>
        <CardHeader
          title="EVOLUCIÓN DE LA RUTINA"
          subtitle={
            metric === "duration"
              ? "Horas por semana"
              : metric === "volume"
                ? "Volumen por semana"
                : "Entrenamientos por semana"
          }
          action={
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  aria-pressed={range === r.id}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    range === r.id
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          }
        />
        <CardBody className="space-y-4">
          {data.length === 0 ? (
            <EmptyState
              title="Sin datos todavía"
              message="Cuando completes entrenamientos de esta rutina verás aquí su evolución."
            />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  interval="preserveStartEnd"
                  minTickGap={18}
                />
                <YAxis
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  width={metric === "volume" ? 48 : 36}
                  domain={["auto", "auto"]}
                  allowDecimals={metric === "workouts" ? false : undefined}
                  tickFormatter={
                    metric === "volume"
                      ? (v) => `${Math.round(Number(v) / 1000)}k`
                      : metric === "duration"
                        ? (v) => `${v}h`
                        : undefined
                  }
                />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatValue(Number(v)), tooltipName]} />
                <Line type="monotone" dataKey="value" stroke="#d71920" strokeWidth={3} dot={{ r: 3, fill: "#d71920" }} />
              </LineChart>
            </ResponsiveContainer>
          )}

          <div className="flex flex-wrap gap-2">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                aria-pressed={metric === m.id}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  metric === m.id
                    ? "bg-stadio-red text-white shadow-sm"
                    : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-gray-200 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/15"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="EJERCICIOS" subtitle={`${routine.exercises.length} ejercicios · ${totalSets} series`} />
        <CardBody className="space-y-5">
          {routine.exercises.map((ex) => {
            const { catalogId, image } = resolveExercise(ex);
            return (
              <div key={ex.id} className="flex gap-3">
                {image ? (
                  <img src={image} alt={ex.name} loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-stadio-gray-light text-stadio-gray dark:bg-white/10">
                    <Dumbbell size={20} />
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  {catalogId ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/client/exercises/${catalogId}`)}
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
