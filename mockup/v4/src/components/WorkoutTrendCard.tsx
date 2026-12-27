import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardBody } from "./Card";
import { computeWeeklyStats, type FinishedTraining, type WeeklyStat } from "../features/training/trainingHistory";
import { formatVolume, usePreferences } from "../features/settings/preferences";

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

const BAR_COLOR = "#d71920";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 11, fill: "#8a8a8a" };

function metricValue(metric: Metric, w: WeeklyStat): number {
  if (metric === "duration") return w.hours;
  if (metric === "workouts") return w.workouts;
  return w.volume;
}

/** Gráfica de evolución de entrenamientos (duración / volumen / nº sesiones). */
export function WorkoutTrendCard({
  workouts,
  title = "ESTADÍSTICAS DE ENTRENAMIENTO",
}: {
  workouts: FinishedTraining[];
  title?: string;
}) {
  const prefs = usePreferences();
  const [range, setRange] = useState<Range>("3m");
  const [metric, setMetric] = useState<Metric>("duration");

  const months = RANGES.find((r) => r.id === range)?.months ?? 3;
  const weeks = useMemo(() => computeWeeklyStats(workouts, months), [workouts, months]);

  const data = weeks.map((w) => ({ label: w.label, value: metricValue(metric, w) }));
  const labelInterval = weeks.length <= 8 ? 0 : Math.max(1, Math.ceil(weeks.length / 8) - 1);

  const maxHours = weeks.reduce((max, w) => Math.max(max, w.hours), 0);
  const hoursTop = Math.max(2, Math.ceil(maxHours / 2) * 2);
  const hourTicks: number[] = [];
  for (let t = 0; t <= hoursTop; t += 2) hourTicks.push(t);

  const formatValue = (v: number) =>
    metric === "duration"
      ? `${v} h`
      : metric === "volume"
        ? formatVolume(Number(v), prefs)
        : `${v}`;
  const tooltipName = metric === "duration" ? "Entrenado" : metric === "volume" ? "Volumen" : "Sesiones";
  const subtitle =
    metric === "duration" ? "Horas por semana" : metric === "volume" ? "Volumen por semana" : "Entrenamientos por semana";

  return (
    <Card>
      <CardHeader
        title={title}
        subtitle={subtitle}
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
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
            <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={labelInterval} />
            <YAxis
              tick={axisTick}
              axisLine={false}
              tickLine={false}
              width={metric === "volume" ? 48 : 40}
              allowDecimals={metric === "workouts" ? false : undefined}
              domain={metric === "duration" ? [0, hoursTop] : undefined}
              ticks={metric === "duration" ? hourTicks : undefined}
              tickFormatter={
                metric === "volume"
                  ? (v) => `${Math.round(Number(v) / 1000)}k`
                  : metric === "duration"
                    ? (v) => `${v}h`
                    : undefined
              }
            />
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => [formatValue(Number(v)), tooltipName]} />
            <Bar dataKey="value" fill={BAR_COLOR} radius={[6, 6, 0, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>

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
  );
}
