import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Dumbbell,
  GitCompare,
  HeartHandshake,
  HeartPulse,
  Lightbulb,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { BackButton } from "../../components/BackButton";
import { EmptyState } from "../../components/EmptyState";
import { Input, Select } from "../../components/Input";
import { useClientProfile } from "../../features/profile/clientProfile";
import { useMeasurements } from "../../features/measurements/measurements";
import {
  getClientAIAnalysis,
  getPeriodComparison,
  getReportPeriodRanges,
  type ExerciseProgression,
  type ProgressionMetric,
  type ProgressionStatus,
  type SummaryInsight,
} from "../../features/ai/clientAnalysis";


type BadgeVariant = "success" | "warning" | "error" | "info" | "neutral";
type PeriodWeeks = 4 | 12 | 26;
type ReportPreset = "4w" | "3m" | "6m" | "custom";

const PERIOD_OPTIONS: { weeks: PeriodWeeks; label: string }[] = [
  { weeks: 4, label: "4 semanas" },
  { weeks: 12, label: "3 meses" },
  { weeks: 26, label: "6 meses" },
];

const MONTHS_ABBR = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS_ABBR[month - 1]} ${year}`;
}

const METRIC_LABELS: Record<ProgressionMetric, string> = {
  weight: "Carga",
  reps: "Repeticiones",
  volume: "Volumen",
  estimated1RM: "1RM estimado",
};

const STATUS_VARIANT: Record<ProgressionStatus, BadgeVariant> = {
  progress: "success",
  limited: "info",
  stable: "neutral",
  stagnation: "warning",
  insufficient: "neutral",
};

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

function formatNumber(value: number | null, unit = "", digits = 1): string {
  if (value === null) return "Sin datos";
  return `${value.toLocaleString("es-ES", { maximumFractionDigits: digits })}${unit}`;
}

function formatPct(value: number | null): string {
  if (value === null) return "No aplicable";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function formatSigned(value: number | null, unit = ""): string {
  if (value === null) return "Sin datos";
  return `${value > 0 ? "+" : ""}${value.toLocaleString("es-ES", {
    maximumFractionDigits: 1,
  })}${unit}`;
}

function metricValue(
  point: ExerciseProgression["points"][number],
  metric: ProgressionMetric
): number | null {
  const value = metric === "estimated1RM" ? point.estimated1RM : point[metric];
  return typeof value === "number" && value > 0 ? value : null;
}

function metricUnit(metric: ProgressionMetric): string {
  if (metric === "reps") return "";
  return " kg";
}

function metricLabel(metric: ProgressionMetric): string {
  return metric === "estimated1RM" ? "1RM estimado (Epley)" : METRIC_LABELS[metric];
}

function InsightBlock({
  title,
  icon: Icon,
  insight,
}: {
  title: string;
  icon: typeof TrendingUp;
  insight: SummaryInsight;
}) {
  const color =
    insight.tone === "positive"
      ? "text-stadio-green"
      : insight.tone === "warning"
        ? "text-stadio-amber"
        : "text-white/70";
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className={`flex items-center gap-2 ${color}`}>
        <Icon size={16} />
        <p className="text-[10px] font-bold uppercase tracking-wider">{title}</p>
      </div>
      <p className="mt-2 text-sm font-extrabold leading-snug text-white">
        {insight.title}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-white/60">
        {insight.description}
      </p>
      <ul className="mt-2 space-y-1">
        {insight.evidence.slice(0, 3).map((item, index) => (
          <li
            key={`${insight.title}-${index}`}
            className="flex gap-1.5 text-[11px] leading-relaxed text-white/45"
          >
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-white/40" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MetricBox({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-stadio-gray">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] text-stadio-gray dark:text-white/40">{hint}</p>}
    </div>
  );
}

export function ClientAI() {
  const profile = useClientProfile();
  const measurements = useMeasurements();

  const [periodWeeks, setPeriodWeeks] = useState<PeriodWeeks>(12);
  const [selectedExercise, setSelectedExercise] = useState("Press banca");
  const [metric, setMetric] = useState<ProgressionMetric>("weight");
  const [reportPreset, setReportPreset] = useState<ReportPreset>("3m");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [comparisonExercise, setComparisonExercise] = useState("Press banca");

  const analysis = useMemo(
    () => getClientAIAnalysis(profile, periodWeeks, measurements),
    [profile, periodWeeks, measurements]
  );

  const effectiveExercise =
    analysis.progressions.find((item) => item.name === selectedExercise)?.name ??
    analysis.progressions[0]?.name ??
    "";
  const progression =
    analysis.progressions.find((item) => item.name === effectiveExercise) ?? null;

  const metricPoints = useMemo(() => {
    if (!progression) return [];
    return progression.points.flatMap((point) => {
      const value = metricValue(point, metric);
      return value === null ? [] : [{ label: point.label, date: point.date, value }];
    });
  }, [progression, metric]);

  const metricChange = progression?.metrics[metric] ?? null;
  const lastPoint =
    progression?.points
      .slice()
      .reverse()
      .find((point) => metricValue(point, metric) !== null) ?? null;
  const previousPoint =
    progression?.points
      .slice()
      .reverse()
      .filter((point) => metricValue(point, metric) !== null)
      .at(1) ?? null;

  const customRangeFrom = customFrom || analysis.period.from;
  const customRangeTo = customTo || analysis.period.to;
  const reportRanges = useMemo(
    () =>
      getReportPeriodRanges(
        reportPreset,
        customRangeFrom,
        customRangeTo
      ),
    [reportPreset, customRangeFrom, customRangeTo]
  );
  const effectiveComparisonExercise =
    analysis.progressions.find((item) => item.name === comparisonExercise)?.name ??
    analysis.progressions[0]?.name ??
    "";
  const comparison = useMemo(
    () =>
      reportRanges && effectiveComparisonExercise
        ? getPeriodComparison(reportRanges, effectiveComparisonExercise)
        : null,
    [reportRanges, effectiveComparisonExercise]
  );

  const maxMuscleSets = Math.max(...analysis.muscle.entries.map((entry) => entry.sets), 1);
  const weightChart = analysis.body.points.map((point) => ({
    label: point.label,
    kg: point.weight,
  }));
  const weeklyVolume = analysis.recovery.weekly.map((week) => ({
    label: week.label,
    kg: week.volume,
  }));

  return (
    <div className="space-y-5">
      <BackButton />
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Análisis inteligente
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Progreso, carga, recuperación y planificación a partir de tus registros reales.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-stadio-black to-gray-800 p-5 dark:from-red-900/60 dark:to-stadio-black sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-white/70">
              <Sparkles size={16} />
              <span className="text-xs font-bold uppercase tracking-wider">
                STADIO AI · Resumen personalizado
              </span>
            </div>
            <Badge variant="neutral">Objetivo: {profile.goal}</Badge>
          </div>
          <p className="mt-3 text-sm text-white/60">
            Periodo analizado: {analysis.period.label}
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <InsightBlock
              title="Tu mayor progreso"
              icon={TrendingUp}
              insight={analysis.summary.greatestProgress}
            />
            <InsightBlock
              title="Principal oportunidad"
              icon={AlertTriangle}
              insight={analysis.summary.opportunity}
            />
            <InsightBlock
              title="Tu siguiente paso"
              icon={ArrowRight}
              insight={analysis.summary.nextStep}
            />
          </div>
          <p className="mt-3 text-[11px] text-white/40">
            Los valores numéricos se calculan con tus registros. Las conclusiones se interpretan a
            partir de esos cálculos; no se inventan mediciones ni sesiones.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 bg-white p-3 dark:border-white/10 dark:bg-white/5">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-gray-200 p-1 dark:border-white/10">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.weeks}
              type="button"
              onClick={() => setPeriodWeeks(option.weeks)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                periodWeeks === option.weeks
                  ? "bg-stadio-red text-white"
                  : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-stadio-gray dark:text-white/40">
          {analysis.period.label}
          {analysis.period.latestWorkoutDate
            ? ` · datos hasta ${formatIsoDate(analysis.period.latestWorkoutDate)}`
            : " · sin entrenamientos registrados"}
        </p>
      </div>

      <Card>
        <CardHeader
          title="PROGRESIÓN DE CARGAS"
          subtitle={
            progression
              ? `Contexto: ${progression.routine ?? "sin rutina"} · ${analysis.period.label}`
              : "Último registro comparable, evolución y siguiente objetivo"
          }
          action={
            progression ? (
              <Select
                value={effectiveExercise}
                onChange={(event) => setSelectedExercise(event.target.value)}
                className="w-44"
                aria-label="Elegir ejercicio"
              >
                {analysis.progressions.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </Select>
            ) : undefined
          }
        />
        <CardBody className="space-y-4">
          {!progression ? (
            <EmptyState
              title="Sin ejercicios comparables"
              message="No hay ejercicios con registros suficientes en el periodo seleccionado."
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-gray-200 p-1 dark:border-white/10">
                {(Object.keys(METRIC_LABELS) as ProgressionMetric[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMetric(key)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      metric === key
                        ? "bg-stadio-red text-white"
                        : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                    }`}
                  >
                    {METRIC_LABELS[key]}
                  </button>
                ))}
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <MetricBox
                  label="Último registro"
                  value={
                    metricChange?.last === null || !metricChange
                      ? "Sin datos"
                      : formatNumber(metricChange.last, metricUnit(metric))
                  }
                  hint={lastPoint ? formatIsoDate(lastPoint.date) : undefined}
                />
                <MetricBox
                  label="Registro anterior"
                  value={
                    metricChange?.previous === null || !metricChange
                      ? "Sin datos"
                      : formatNumber(metricChange.previous, metricUnit(metric))
                  }
                  hint={previousPoint ? formatIsoDate(previousPoint.date) : undefined}
                />
                <MetricBox
                  label="Variación del periodo"
                  value={formatPct(metricChange?.deltaPct ?? null)}
                  hint={`${metricLabel(metric)} · inicio a fin`}
                />
                <MetricBox
                  label="Estado"
                  value={progression.statusLabel}
                  hint={`${progression.sessions} sesiones · ${progression.weeks} semanas`}
                />
              </div>

              {metricPoints.length < 2 ? (
                <p className="rounded-xl border border-gray-100 px-3 py-4 text-center text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
                  No hay suficientes registros de {metricLabel(metric).toLowerCase()} para dibujar
                  una evolución.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={metricPoints} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: "#8a8a8a" }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={12}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: "#8a8a8a" }}
                      axisLine={false}
                      tickLine={false}
                      width={metric === "reps" ? 34 : 48}
                      allowDecimals={metric !== "reps"}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => [
                        `${value}${metricUnit(metric)}`,
                        metricLabel(metric),
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#d71920"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#d71920" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}

              <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={STATUS_VARIANT[progression.status]}>
                    {progression.statusLabel}
                  </Badge>
                  {progression.suggestedLoad !== null && (
                    <Badge variant="info">
                      Siguiente carga: {formatNumber(progression.suggestedLoad, " kg")}
                    </Badge>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
                  {progression.statusDescription}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/70">
                  <span className="font-bold text-stadio-black dark:text-white">Recomendación:</span>{" "}
                  {progression.recommendation}
                </p>
                {progression.dataNote && (
                  <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
                    {progression.dataNote}
                  </p>
                )}
              </div>
            </>
          )}
        </CardBody>
      </Card>

      <Card className="border-stadio-red/20 bg-stadio-red/[0.02]">
        <CardHeader
          title="PRÓXIMA SESIÓN"
          subtitle="Recomendación vinculada a tu planificación real"
          action={<CalendarDays size={18} className="text-stadio-red" />}
        />
        <CardBody className="space-y-3">
          {analysis.nextSession.hasNext ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                    {analysis.nextSession.routine}
                  </p>
                  <p className="text-xs text-stadio-gray">
                    {analysis.nextSession.date
                      ? formatIsoDate(analysis.nextSession.date)
                      : ""}
                    {analysis.nextSession.focusExercise
                      ? ` · ${analysis.nextSession.focusExercise}`
                      : ""}
                  </p>
                </div>
                <Badge variant="warning">Sesión planificada</Badge>
              </div>
              <p className="text-sm leading-relaxed text-stadio-gray-dark dark:text-white/70">
                {analysis.nextSession.suggestion}
              </p>
              <ul className="space-y-1">
                {analysis.nextSession.evidence.map((item, index) => (
                  <li
                    key={`${item}-${index}`}
                    className="flex gap-1.5 text-[11px] text-stadio-gray dark:text-white/50"
                  >
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-stadio-red" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to={analysis.nextSession.to}
                className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
              >
                {analysis.nextSession.linkLabel} <ChevronRight size={13} />
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm text-stadio-gray-dark dark:text-white/60">
                {analysis.nextSession.suggestion}
              </p>
              <Link
                to={analysis.nextSession.to}
                className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
              >
                {analysis.nextSession.linkLabel} <ChevronRight size={13} />
              </Link>
            </>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="EQUILIBRIO MUSCULAR"
            subtitle={`Series por grupo · ${analysis.period.label}`}
            action={<Dumbbell size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            {!analysis.muscle.hasData ? (
              <EmptyState
                title="Sin datos musculares"
                message="No hay series registradas en el periodo seleccionado."
              />
            ) : (
              <>
                <div className="space-y-2">
                  {analysis.muscle.entries.map((entry) => (
                    <div key={entry.muscle}>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-stadio-black dark:text-white">
                          {entry.muscle}
                        </span>
                        <span className="text-stadio-gray">
                          {entry.sets} series · {entry.sharePct}% · {entry.sessions} sesiones ·{" "}
                          {entry.weeks} semanas
                        </span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                        <div
                          className="h-full rounded-full bg-stadio-red"
                          style={{ width: `${Math.max(2, (entry.sets / maxMuscleSets) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <MetricBox label="Trabajo de empuje" value={`${analysis.muscle.pushSets} series`} />
                  <MetricBox label="Trabajo de tirón" value={`${analysis.muscle.pullSets} series`} />
                </div>
                <p className="text-xs text-stadio-gray dark:text-white/50">
                  Ratio empuje/tirón:{" "}
                  <span className="font-bold text-stadio-black dark:text-white">
                    {analysis.muscle.ratio === null ? "Sin datos suficientes" : analysis.muscle.ratio}
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
                  {analysis.muscle.finding}
                </p>
                <p className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-[11px] leading-relaxed text-stadio-gray-dark dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-white/60">
                  {analysis.muscle.goalNote} {analysis.muscle.limitation}
                </p>
                {analysis.muscle.unclassifiedSets > 0 && (
                  <p className="text-[11px] text-stadio-amber">
                    {analysis.muscle.unclassifiedSets} series no se pudieron clasificar por grupo
                    muscular y no se han inventado.
                  </p>
                )}
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="PLANIFICACIÓN Y ADHERENCIA"
            subtitle="Sesiones vencidas y próximas"
            action={
              <Link
                to="/client/profile/calendar"
                className="text-xs font-bold text-stadio-red hover:underline"
              >
                Ver calendario
              </Link>
            }
          />
          <CardBody className="space-y-4">
            {!analysis.planning.hasData ? (
              <EmptyState
                title="Sin planificación registrada"
                message="No hay sesiones planificadas para tu perfil. Revisa tu calendario o pide a tu entrenador que asigne la semana."
              />
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <MetricBox
                    label="Sesiones vencidas"
                    value={`${analysis.planning.completedDue}/${analysis.planning.duePlanned}`}
                    hint="Completadas / planificadas"
                  />
                  <MetricBox
                    label="Adherencia"
                    value={
                      analysis.planning.adherencePct === null
                        ? "Sin datos"
                        : `${analysis.planning.adherencePct}%`
                    }
                    hint={analysis.planning.periodLabel}
                  />
                  <MetricBox
                    label="Próximas sesiones"
                    value={String(analysis.planning.upcoming)}
                    hint="En el calendario"
                  />
                  <MetricBox
                    label="Plan / objetivo"
                    value={`${formatNumber(analysis.planning.plannedPerWeek, " /sem")} · ${analysis.planning.targetFrequency}/sem`}
                    hint="Plan registrado / objetivo del perfil"
                  />
                </div>

                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                    Adherencia por semana vencida
                  </p>
                  <div className="space-y-2">
                    {analysis.planning.weekly.map((week) => (
                      <div key={week.key}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-stadio-black dark:text-white">
                            {week.label}
                          </span>
                          <span className="text-stadio-gray">
                            {week.completed}/{week.planned} · {week.pct ?? 0}%
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                          <div
                            className="h-full rounded-full bg-stadio-green"
                            style={{ width: `${week.pct ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                    Distribución semanal
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7">
                    {analysis.planning.weekdays.map((day) => (
                      <div
                        key={day.label}
                        className="rounded-lg bg-stadio-gray-light p-2 text-center dark:bg-white/5"
                      >
                        <p className="text-[10px] font-bold text-stadio-gray">
                          {day.label.slice(0, 3)}
                        </p>
                        <p className="text-xs font-extrabold text-stadio-black dark:text-white">
                          {day.completed}/{day.planned}
                        </p>
                        {day.upcoming > 0 && (
                          <p className="text-[9px] text-stadio-blue">{day.upcoming} próx.</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <ul className="space-y-1.5">
                  {analysis.planning.tips.map((tip) => (
                    <li
                      key={tip}
                      className="flex gap-2 text-xs text-stadio-gray-dark dark:text-white/60"
                    >
                      <span className="text-stadio-red">•</span> {tip}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="RECUPERACIÓN Y CARGA DE ENTRENAMIENTO"
            subtitle="Datos observados y límites de interpretación"
            action={<HeartPulse size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            {!analysis.recovery.hasData ? (
              <EmptyState
                title="Sin datos de carga"
                message="No hay entrenamientos registrados en el periodo seleccionado."
              />
            ) : (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <MetricBox
                    label="Sesiones/semana"
                    value={analysis.recovery.avgSessionsPerWeek.toFixed(1)}
                    hint={`${analysis.recovery.sessions} sesiones en el periodo`}
                  />
                  <MetricBox
                    label="Duración media"
                    value={`${analysis.recovery.avgDuration} min`}
                    hint="Por sesión"
                  />
                  <MetricBox
                    label="Volumen medio"
                    value={`${analysis.recovery.avgVolumePerSession.toLocaleString("es-ES")} kg`}
                    hint="Por sesión"
                  />
                  <MetricBox
                    label="Descanso entre sesiones"
                    value={
                      analysis.recovery.averageRestDays === null
                        ? "Sin datos"
                        : `${analysis.recovery.averageRestDays.toFixed(1)} días`
                    }
                    hint={
                      analysis.recovery.minRestDays === null
                        ? undefined
                        : `Mínimo ${analysis.recovery.minRestDays} días`
                    }
                  />
                </div>

                {weeklyVolume.length > 1 && (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={weeklyVolume} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 10, fill: "#8a8a8a" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#8a8a8a" }}
                        axisLine={false}
                        tickLine={false}
                        width={46}
                      />
                      <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value} kg`, "Volumen"]} />
                      <Bar dataKey="kg" fill="#d71920" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}

                <div className="space-y-1.5">
                  {analysis.recovery.findings.map((finding, index) => (
                    <p
                      key={`${finding}-${index}`}
                      className="flex gap-2 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60"
                    >
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-stadio-green" />
                      {finding}
                    </p>
                  ))}
                </div>
                <p className="rounded-lg border border-amber-100 bg-amber-50/60 p-3 text-[11px] leading-relaxed text-stadio-gray-dark dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-white/60">
                  {analysis.recovery.interpretation}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.recovery.missing.map((item) => (
                    <Badge key={item} variant="neutral">
                      Sin registrar: {item}
                    </Badge>
                  ))}
                </div>
                <ul className="space-y-1.5">
                  {analysis.recovery.tips.map((tip) => (
                    <li
                      key={tip}
                      className="flex gap-2 text-xs text-stadio-gray-dark dark:text-white/60"
                    >
                      <span className="text-stadio-red">•</span> {tip}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="ALINEACIÓN CON TU OBJETIVO"
            subtitle={profile.goal}
            action={<Target size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            {!analysis.goal.hasData ? (
              <EmptyState
                title="Sin sesiones para evaluar"
                message="Registra entrenamientos para comparar tu objetivo con la planificación."
              />
            ) : (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.goal.goalDistribution.map((entry) => (
                    <Badge key={entry.goal} variant="neutral">
                      {entry.goal}: {entry.count}
                    </Badge>
                  ))}
                </div>
                <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
                  <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                    {analysis.goal.compatibleSessions} de {analysis.goal.totalSessions} sesiones
                    compatibles
                  </p>
                  <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                    {analysis.goal.verdict}
                  </p>
                </div>
                <p className="text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
                  {analysis.goal.recommendation}
                </p>
                <p className="text-[11px] text-stadio-gray dark:text-white/40">
                  {analysis.goal.weightNote} La compatibilidad es una orientación, no una nota de
                  calidad del entrenamiento.
                </p>
              </>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="EVOLUCIÓN CORPORAL"
          subtitle="Peso y medidas registradas"
          action={
            <Link
              to="/client/profile/measures"
              className="text-xs font-bold text-stadio-red hover:underline"
            >
              Registrar medidas
            </Link>
          }
        />
        <CardBody className="space-y-4">
          {!analysis.body.hasData ? (
            <EmptyState
              title="Sin evolución corporal suficiente"
              message={analysis.body.message}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">Peso actual: {formatNumber(analysis.body.currentWeight, " kg")}</Badge>
                <Badge variant="neutral">Objetivo: {formatNumber(analysis.body.targetWeight, " kg")}</Badge>
                <Badge variant="neutral">{analysis.body.periodLabel}</Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <MetricBox
                  label="Cambio de peso"
                  value={`${formatSigned(analysis.body.weightChange, " kg")} (${formatPct(
                    analysis.body.weightChangePct
                  )})`}
                />
                <MetricBox
                  label="Cintura"
                  value={formatNumber(analysis.body.latestWaist, " cm")}
                  hint={
                    analysis.body.waistChange === null
                      ? "Sin cambio comparable"
                      : `Cambio: ${formatSigned(analysis.body.waistChange, " cm")}`
                  }
                />
                <MetricBox
                  label="Masa magra"
                  value={formatNumber(analysis.body.latestLeanMass, " kg")}
                  hint={
                    analysis.body.leanMassChange === null
                      ? "Sin cambio comparable"
                      : `Cambio: ${formatSigned(analysis.body.leanMassChange, " kg")}`
                  }
                />
              </div>
              {(analysis.body.latestChest !== null ||
                analysis.body.latestAbdomen !== null ||
                analysis.body.latestHips !== null) && (
                <div className="flex flex-wrap gap-2">
                  {analysis.body.latestChest !== null && (
                    <Badge variant="neutral">Pecho: {formatNumber(analysis.body.latestChest, " cm")}</Badge>
                  )}
                  {analysis.body.latestAbdomen !== null && (
                    <Badge variant="neutral">Abdomen: {formatNumber(analysis.body.latestAbdomen, " cm")}</Badge>
                  )}
                  {analysis.body.latestHips !== null && (
                    <Badge variant="neutral">Caderas: {formatNumber(analysis.body.latestHips, " cm")}</Badge>
                  )}
                </div>
              )}
              {weightChart.length > 1 && (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={weightChart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: "#8a8a8a" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#8a8a8a" }}
                      axisLine={false}
                      tickLine={false}
                      width={42}
                    />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value} kg`, "Peso"]} />
                    <Line
                      type="monotone"
                      dataKey="kg"
                      stroke="#2563eb"
                      strokeWidth={3}
                      dot={{ r: 3, fill: "#2563eb" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
              <p className="text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
                {analysis.body.goalNote}
              </p>
              <p className="text-[11px] text-stadio-gray dark:text-white/40">
                {analysis.body.message} No se generan predicciones corporales.
              </p>
            </>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="EVOLUCIÓN E INFORMES"
          subtitle="Comparación del periodo actual con el anterior"
          action={<GitCompare size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-gray-200 p-1 dark:border-white/10">
            {(
              [
                { id: "4w", label: "4 semanas" },
                { id: "3m", label: "3 meses" },
                { id: "6m", label: "6 meses" },
                { id: "custom", label: "Personalizado" },
              ] as { id: ReportPreset; label: string }[]
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setReportPreset(option.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  reportPreset === option.id
                    ? "bg-stadio-red text-white"
                    : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {reportPreset === "custom" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Desde
                </span>
                <Input
                  type="date"
                  value={customRangeFrom}
                  onChange={(event) => setCustomFrom(event.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Hasta
                </span>
                <Input
                  type="date"
                  value={customRangeTo}
                  onChange={(event) => setCustomTo(event.target.value)}
                />
              </label>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                Ejercicio para comparar
              </span>
              <Select
                value={effectiveComparisonExercise}
                onChange={(event) => setComparisonExercise(event.target.value)}
                disabled={analysis.progressions.length === 0}
              >
                {analysis.progressions.length === 0 ? (
                  <option value="">Sin ejercicios</option>
                ) : (
                  analysis.progressions.map((item) => (
                    <option key={item.name} value={item.name}>
                      {item.name}
                    </option>
                  ))
                )}
              </Select>
            </label>
            {reportRanges && (
              <div className="rounded-lg bg-stadio-gray-light p-3 text-xs dark:bg-white/5">
                <p className="font-bold text-stadio-black dark:text-white">
                  Periodo A: {reportRanges.periodA.label}
                </p>
                <p className="text-stadio-gray">
                  Periodo B: {reportRanges.periodB.label}
                </p>
                <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
                  El periodo B es el intervalo inmediatamente anterior de igual duración.
                </p>
              </div>
            )}
          </div>

          {!comparison ? (
            <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              Selecciona un periodo personalizado válido para comparar.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 text-left dark:border-white/10">
                      <th scope="col" className="py-2 pr-3 text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                        Métrica
                      </th>
                      <th scope="col" className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                        Periodo A
                      </th>
                      <th scope="col" className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                        Periodo B
                      </th>
                      <th scope="col" className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                        Diferencia
                      </th>
                      <th scope="col" className="py-2 pl-3 text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                        Variación
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparison.rows.map((row) => (
                      <tr key={row.label} className="border-b border-gray-50 last:border-0 dark:border-white/5">
                        <td className="py-2 pr-3 font-semibold text-stadio-black dark:text-white">
                          {row.label}
                        </td>
                        <td className="px-3 py-2 text-stadio-gray-dark dark:text-white/70">{row.a}</td>
                        <td className="px-3 py-2 text-stadio-gray-dark dark:text-white/70">{row.b}</td>
                        <td className="px-3 py-2 text-stadio-gray-dark dark:text-white/70">
                          {row.diff === null ? "—" : `${row.diff > 0 ? "+" : ""}${row.diff.toLocaleString("es-ES", { maximumFractionDigits: 1 })}${row.unit}`}
                        </td>
                        <td className="py-2 pl-3 font-bold text-stadio-black dark:text-white">
                          {row.variationPct === null ? "—" : formatPct(row.variationPct)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {comparison.notes.length > 0 && (
                <ul className="space-y-1">
                  {comparison.notes.map((note) => (
                    <li key={note} className="text-[11px] text-stadio-gray dark:text-white/50">
                      • {note}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="RECOMENDACIONES Y HÁBITOS"
          subtitle="Prioriza lo que tus registros permiten justificar"
          action={<HeartHandshake size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-4">
          <div className="space-y-2">
            {analysis.habits.personalized.length === 0 ? (
              <p className="text-sm text-stadio-gray dark:text-white/50">
                No hay recomendaciones personalizadas adicionales con los datos actuales.
              </p>
            ) : (
              analysis.habits.personalized.map((habit) => (
                <div
                  key={habit}
                  className="flex items-start gap-2.5 rounded-xl border border-gray-100 p-3 text-sm text-stadio-gray-dark dark:border-white/10 dark:text-white/70"
                >
                  <Lightbulb size={16} className="mt-0.5 shrink-0 text-stadio-red" />
                  {habit}
                </div>
              ))
            )}
          </div>
          <details className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
            <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-stadio-gray">
              Hábitos generales
            </summary>
            <ul className="mt-2 space-y-1.5">
              {analysis.habits.general.map((habit) => (
                <li key={habit} className="flex gap-2 text-xs text-stadio-gray-dark dark:text-white/60">
                  <span className="text-stadio-gray">•</span> {habit}
                </li>
              ))}
            </ul>
          </details>
        </CardBody>
      </Card>
    </div>
  );
}
