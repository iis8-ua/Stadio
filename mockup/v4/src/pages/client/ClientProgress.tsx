import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Dumbbell,
  Medal,
  Scale,
  Settings,
  TrendingUp,
} from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Select } from "../../components/Input";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { ManageGoalsModal } from "../../components/goals/ManageGoalsModal";
import { ClientAISummaryCard } from "../../components/ai/ClientAISummaryCard";
import { getClientProfile } from "../../features/profile/clientProfile";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { computeGoalProgress, GOAL_TYPE_ICON, goalTargetLabel, MOCK_GOALS, type Goal } from "../../features/goals/goals";
import { formatVolume, formatWeight, usePreferences } from "../../features/settings/preferences";
import {
  PROGRESS_YEARS,
  MONTHS_FULL,
  exerciseLoadSeries,
  PROGRESS_EXERCISES,
  bodyWeightSeries,
  volumeMonthlySeries,
} from "../../data/progress";
import type { FinishedTraining } from "../../features/training/trainingHistory";
import { useClientTrainingHistory } from "../../features/training/trainingLogs";
import type { LucideIcon } from "lucide-react";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 12, fill: "#8a8a8a" };

const MONTHS_ABBR = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const RECORD_EXERCISES = ["Press banca", "Sentadilla", "Peso muerto rumano", "Remo con barra", "Press militar"];

const DATA_YEAR = 2026;
const endMonthFor = (y: number) => (y === DATA_YEAR ? 7 : 11);

function fmtDay(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS_ABBR[month - 1]} ${year}`;
}

function absMonthOf(iso: string): number {
  return Number(iso.slice(0, 4)) * 12 + (Number(iso.slice(5, 7)) - 1);
}

function pctChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function groupOf(bodyPart?: string): string {
  if (!bodyPart) return "Otros";
  if (bodyPart === "Bíceps" || bodyPart === "Tríceps") return "Brazos";
  return bodyPart;
}

interface PersonalRecord {
  exercise: string;
  value: number;
  date: string;
  type: string;
}

/** Récords (carga máxima por ejercicio + volumen por sesión) del conjunto de entrenamientos. */
function computeRecords(workouts: FinishedTraining[]): PersonalRecord[] {
  const records: PersonalRecord[] = [];
  for (const name of RECORD_EXERCISES) {
    let best: { weight: number; date: string } | null = null;
    for (const w of workouts) {
      for (const e of w.exercises) {
        if (e.name === name && e.weight > 0 && (!best || e.weight > best.weight)) {
          best = { weight: e.weight, date: w.date };
        }
      }
    }
    if (best) records.push({ exercise: name, value: best.weight, date: best.date, type: "Carga máxima" });
  }
  if (workouts.length > 0) {
    const maxVolume = workouts.reduce((a, b) => (b.volume > a.volume ? b : a));
    records.push({ exercise: maxVolume.routine, value: maxVolume.volume, date: maxVolume.date, type: "Volumen por sesión" });
  }
  return records;
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  change,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  change?: number;
}) {
  const positive = (change ?? 0) >= 0;
  return (
    <Card>
      <CardBody className="p-4">
        <div className="flex items-center justify-between">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
            <Icon size={18} />
          </span>
          {change !== undefined && (
            <span className={`inline-flex items-center gap-0.5 text-xs font-semibold ${positive ? "text-stadio-green" : "text-stadio-red"}`}>
              {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              {positive ? "+" : ""}
              {change}%
            </span>
          )}
        </div>
        <p className="mt-2 text-lg font-extrabold text-stadio-black dark:text-white">{value}</p>
        <p className="text-xs text-stadio-gray">{label}</p>
      </CardBody>
    </Card>
  );
}

export function ClientProgress({ embedded = false }: { embedded?: boolean }) {
  const client = useCurrentClient();
  const profile = getClientProfile(client.id);
  const prefs = usePreferences();

  const [year, setYear] = useState(DATA_YEAR);
  const [from, setFrom] = useState(5);
  const [to, setTo] = useState(7);
  const [exercise, setExercise] = useState("Press banca");
  const [metric, setMetric] = useState<"load" | "volume">("load");
  const [goals, setGoals] = useState<Goal[]>(MOCK_GOALS);
  const [goalsOpen, setGoalsOpen] = useState(false);

  const allWorkouts = useClientTrainingHistory(client.id);

  const setFromMonth = (m: number) => {
    setFrom(m);
    if (m > to) setTo(m);
  };
  const setToMonth = (m: number) => setTo(Math.max(m, from));

  const applyPreset = (preset: "mes" | "3m" | "6m" | "año") => {
    const end = endMonthFor(year);
    if (preset === "mes") { setFrom(end); setTo(end); }
    else if (preset === "3m") { setFrom(Math.max(0, end - 2)); setTo(end); }
    else if (preset === "6m") { setFrom(Math.max(0, end - 5)); setTo(end); }
    else { setFrom(0); setTo(11); }
  };

  // --- Periodo seleccionado ---
  const span = to - from + 1;
  const absFrom = year * 12 + from;
  const absTo = year * 12 + to;

  const periodWorkouts = useMemo(
    () => allWorkouts.filter((w) => { const m = absMonthOf(w.date); return m >= absFrom && m <= absTo; }),
    [allWorkouts, absFrom, absTo]
  );
  const prevWorkouts = useMemo(
    () => allWorkouts.filter((w) => { const m = absMonthOf(w.date); return m >= absFrom - span && m <= absFrom - 1; }),
    [allWorkouts, absFrom, span]
  );

  const totalVolume = periodWorkouts.reduce((a, w) => a + w.volume, 0);
  const prevVolume = prevWorkouts.reduce((a, w) => a + w.volume, 0);
  const periodWeeks = Math.max(1, Math.round(span * 4.345));
  const frequency = periodWorkouts.length / periodWeeks;
  const prevFrequency = prevWorkouts.length / periodWeeks;

  const periodRecords = useMemo(() => computeRecords(periodWorkouts), [periodWorkouts]);

  // --- Evolución de fuerza ---
  const loadSeries = exerciseLoadSeries(exercise, year, from, to);
  const volumeSeries = volumeMonthlySeries(year, from, to);
  const series = metric === "load" ? loadSeries : volumeSeries;
  const seriesFirst = series[0]?.kg ?? 0;
  const seriesLast = series[series.length - 1]?.kg ?? 0;
  const seriesPct = seriesFirst > 0 ? Math.abs((seriesLast - seriesFirst) / seriesFirst) * 100 : 0;

  // --- Peso corporal ---
  const weightSeries = bodyWeightSeries(year, from, to, profile.weight);
  const weightFirst = weightSeries[0]?.kg ?? profile.weight;
  const weightLast = weightSeries[weightSeries.length - 1]?.kg ?? profile.weight;
  const weightDiff = Math.round((weightLast - weightFirst) * 10) / 10;
  const weightDomain = weightSeries.length > 0
    ? [Math.max(0, Math.floor(Math.min(...weightSeries.map((p) => p.kg))) - 1), Math.ceil(Math.max(...weightSeries.map((p) => p.kg))) + 1]
    : [70, 80];

  // --- Distribución por grupos musculares ---
  const distribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of periodWorkouts) {
      for (const e of w.exercises) {
        const g = groupOf(e.bodyPart);
        map.set(g, (map.get(g) ?? 0) + e.sets);
      }
    }
    return [...map.entries()].map(([group, sets]) => ({ group, sets })).sort((a, b) => b.sets - a.sets);
  }, [periodWorkouts]);
  const maxDist = distribution.reduce((max, d) => Math.max(max, d.sets), 1);

  return (
    <div className="space-y-5">
      {/* A. Encabezado y filtros */}
      <div className="flex flex-col gap-3">
        {!embedded && (
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Mi progreso</h1>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">Evolución de tu rendimiento</p>
          </div>
        )}

        <Card>
          <CardBody className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Ejercicio</span>
              <Select value={exercise} onChange={(e) => setExercise(e.target.value)} className="w-44">
                {PROGRESS_EXERCISES.map((ex) => (
                  <option key={ex} value={ex}>{ex}</option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Año</span>
              <Select value={year} onChange={(e) => setYear(Number(e.target.value))} className="w-24">
                {PROGRESS_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Desde</span>
              <Select value={from} onChange={(e) => setFromMonth(Number(e.target.value))} className="w-32">
                {MONTHS_FULL.map((m, i) => (
                  <option key={m} value={i}>{m}</option>
                ))}
              </Select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Hasta</span>
              <Select value={to} onChange={(e) => setToMonth(Number(e.target.value))} className="w-32">
                {MONTHS_FULL.map((m, i) => (
                  <option key={m} value={i}>{m}</option>
                ))}
              </Select>
            </label>
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {([["mes", "1 mes"], ["3m", "3 meses"], ["6m", "6 meses"], ["año", "1 año"]] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className="rounded-md px-2.5 py-1.5 text-xs font-bold text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                >
                  {label}
                </button>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* B. Tarjetas de resumen */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard
          icon={Dumbbell}
          label="Entrenamientos"
          value={String(periodWorkouts.length)}
          change={pctChange(periodWorkouts.length, prevWorkouts.length)}
        />
        <SummaryCard
          icon={Calendar}
          label="Frecuencia media (sesiones/semana)"
          value={`${frequency.toFixed(1)}`}
          change={pctChange(frequency, prevFrequency)}
        />
        <SummaryCard
          icon={TrendingUp}
          label="Volumen total levantado (kg)"
          value={formatVolume(totalVolume, prefs)}
          change={pctChange(totalVolume, prevVolume)}
        />
        <SummaryCard
          icon={Medal}
          label="Récords en el periodo"
          value={String(periodRecords.length)}
        />
      </div>

      {/* C. Mis objetivos */}
      <Card>
        <CardHeader
          title="MIS OBJETIVOS"
          subtitle={`${goals.length} ${goals.length === 1 ? "objetivo" : "objetivos"}`}
          action={
            <Button variant="secondary" size="sm" onClick={() => setGoalsOpen(true)}>
              <Settings size={15} />
            </Button>
          }
        />
        <CardBody>
          {goals.length === 0 ? (
            <EmptyState title="Sin objetivos" message="Crea tu primer objetivo para seguir tu evolución." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-3">
              {goals.map((g) => {
                const progress = computeGoalProgress(g, allWorkouts, profile.weight);
                const Icon = GOAL_TYPE_ICON[g.type];
                const status = !progress ? "Pendiente de datos" : progress.pct >= 100 ? "Completado" : "En curso";
                return (
                  <div key={g.id} className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
                    <div className="flex items-start justify-between gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                        <Icon size={16} />
                      </span>
                      <span className="shrink-0 rounded-full bg-stadio-gray-light px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-stadio-gray-dark dark:bg-white/10 dark:text-white/60">
                        {status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-bold text-stadio-black dark:text-white">{g.name}</p>
                    <p className="text-xs text-stadio-gray dark:text-white/50">Meta: {goalTargetLabel(g)}</p>
                    {progress ? (
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-stadio-gray-dark dark:text-white/60">
                          <span>{progress.currentLabel}</span>
                          <span>{progress.pct}%</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                          <div className="h-full rounded-full bg-stadio-red" style={{ width: `${progress.pct}%` }} />
                        </div>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-stadio-gray dark:text-white/40">Aún no hay datos suficientes.</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {/* D. Evolución de fuerza */}
      <Card>
        <CardHeader
          title={`${exercise} · Evolución de ${metric === "load" ? "carga máxima" : "volumen"}`}
          subtitle={
            series.length >= 2 && seriesFirst > 0
              ? `${metric === "load" ? formatWeight(seriesFirst, prefs) : formatVolume(seriesFirst, prefs)} → ${
                  metric === "load" ? formatWeight(seriesLast, prefs) : formatVolume(seriesLast, prefs)
                } · ${seriesLast >= seriesFirst ? "+" : "-"}${seriesPct.toFixed(1).replace(".", ",")}%`
              : undefined
          }
          action={
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {([["load", "Carga"], ["volume", "Volumen"]] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMetric(id)}
                  aria-pressed={metric === id}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    metric === id ? "bg-stadio-red text-white" : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          }
        />
        <CardBody>
          {series.length < 2 ? (
            <EmptyState title="Sin datos suficientes" message="Amplía el intervalo para ver la evolución de este ejercicio." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} width={48} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [metric === "load" ? formatWeight(Number(v), prefs) : formatVolume(Number(v), prefs), metric === "load" ? "Carga" : "Volumen"]}
                />
                <Line type="monotone" dataKey="kg" stroke="#d71920" strokeWidth={3} dot={{ r: 4, fill: "#d71920" }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      {/* F. Récords personales */}
      <Card>
        <CardHeader title="RÉCORDS PERSONALES" subtitle={`En el periodo seleccionado (${MONTHS_FULL[from]} – ${MONTHS_FULL[to]} ${year})`} action={<Medal size={18} className="text-stadio-gray" />} />
        <CardBody>
          {periodRecords.length === 0 ? (
            <EmptyState title="Todavía sin récords" message="Registra entrenamientos con cargas para ver aquí tus mejores marcas." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {periodRecords.map((r) => (
                <div key={`${r.type}-${r.exercise}`} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{r.exercise}</p>
                    <p className="text-xs text-stadio-gray dark:text-white/50">{r.type} · {fmtDay(r.date)}</p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold text-stadio-red">
                    {r.type === "Carga máxima" ? formatWeight(r.value, prefs) : formatVolume(r.value, prefs)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* G. Peso corporal */}
      <Card>
        <CardHeader
          title="Peso corporal"
          subtitle={`Objetivo: ${formatWeight(profile.targetWeight, prefs)}`}
          action={<Scale size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          {weightSeries.length === 0 ? (
            <EmptyState title="Sin mediciones" message="Registra tu peso para ver su evolución." />
          ) : (
            <>
              <div className="flex flex-wrap gap-3">
                <div className="rounded-xl bg-stadio-gray-light px-3 py-2 dark:bg-white/5">
                  <p className="text-xs text-stadio-gray">Peso más reciente</p>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{formatWeight(weightLast, prefs)}</p>
                </div>
                <div className="rounded-xl bg-stadio-gray-light px-3 py-2 dark:bg-white/5">
                  <p className="text-xs text-stadio-gray">Diferencia en el periodo</p>
                  <p className={`text-sm font-bold ${weightDiff <= 0 ? "text-stadio-green" : "text-stadio-red"}`}>
                    {weightDiff > 0 ? "+" : ""}
                    {weightDiff.toLocaleString("es-ES")} {prefs.weightUnit}
                  </p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={weightSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} />
                  <YAxis domain={weightDomain} tick={axisTick} axisLine={false} tickLine={false} width={40} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatWeight(Number(v), prefs), "Peso"]} />
                  <Line type="monotone" dataKey="kg" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: "#2563eb" }} />
                </LineChart>
              </ResponsiveContainer>
            </>
          )}
        </CardBody>
      </Card>

      {/* H. Distribución por grupos musculares */}
      {distribution.length > 0 && (
        <Card>
          <CardHeader title="DISTRIBUCIÓN POR GRUPOS MUSCULARES" subtitle={`Series registradas · ${MONTHS_FULL[from]} – ${MONTHS_FULL[to]} ${year}`} />
          <CardBody className="space-y-2.5">
            {distribution.map((d) => (
              <div key={d.group} className="flex items-center gap-3">
                <span className="w-20 shrink-0 text-xs font-semibold text-stadio-gray-dark dark:text-white/70">{d.group}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                  <span className="block h-full rounded-full bg-stadio-red" style={{ width: `${(d.sets / maxDist) * 100}%` }} />
                </span>
                <span className="w-16 shrink-0 text-right text-xs font-bold text-stadio-black dark:text-white">{d.sets} series</span>
              </div>
            ))}
          </CardBody>
        </Card>
      )}

      <ClientAISummaryCard />

      <ManageGoalsModal
        open={goalsOpen}
        goals={goals}
        workouts={allWorkouts}
        currentWeight={profile.weight}
        onClose={() => setGoalsOpen(false)}
        onCreate={(goal) => setGoals((list) => [...list, goal])}
        onUpdate={(goal) => setGoals((list) => list.map((g) => (g.id === goal.id ? goal : g)))}
        onDelete={(goal) => setGoals((list) => list.filter((g) => g.id !== goal.id))}
      />
    </div>
  );
}
