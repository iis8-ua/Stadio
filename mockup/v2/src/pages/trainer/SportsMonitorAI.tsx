import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { EmptyState, ErrorState } from "../../components/EmptyState";
import { Select } from "../../components/Input";
import { findEmployeeById } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { SPORT_INFO, SPORTS_CLASS_TEMPLATES } from "../../features/sports/sportsConfig";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import {
  getSportsAnalysis,
  SPORTS_PERIOD_OPTIONS,
  type AttentionItem,
  type DemandBreakdown,
  type SportsAnalysisPeriod,
  type SportsRecommendation,
} from "../../features/sports/sportsMonitorAnalysis";
import { formatDateShort } from "../../utils/date";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 11, fill: "#8a8a8a" };

function formatDelta(value: number | null): string {
  if (value === null) return "Sin datos comparables";
  if (value === 0) return "Sin cambios";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function SportsMonitorAI() {
  const { trainerEmployeeId } = useAuth();
  const reservations = useSportsReservations();
  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainer = findEmployeeById(currentTrainerId);
  const [period, setPeriod] = useState<SportsAnalysisPeriod>("current");

  const myTemplates = useMemo(
    () =>
      SPORTS_CLASS_TEMPLATES.filter(
        (template) => template.monitorId === currentTrainerId
      ),
    [currentTrainerId]
  );
  const analysis = useMemo(
    () =>
      trainer
        ? getSportsAnalysis(myTemplates, reservations, period)
        : null,
    [trainer, myTemplates, reservations, period]
  );

  if (!trainer || !analysis) {
    return (
      <ErrorState
        title="No se ha podido cargar el análisis"
        message="No se encontró el perfil del monitor deportivo."
      />
    );
  }

  const { metrics, period: range, weeklyDemand, breakdown, recommendations } = analysis;
  const weeksWithReservations = weeklyDemand.filter(
    (week) => week.reservations > 0
  ).length;
  const coverage =
    weeklyDemand.length > 0 ? weeksWithReservations / weeklyDemand.length : 0;
  const showChart =
    weeklyDemand.length > 1 &&
    weeksWithReservations >= 3 &&
    (weeklyDemand.length === 4 || coverage >= 0.5);

  const historyMessage =
    weeklyDemand.length === 1
      ? "Selecciona «Últimas 4 semanas» o «Últimos 3 meses» para analizar la evolución."
      : weeksWithReservations === 0
        ? "No hay reservas registradas en el periodo seleccionado."
        : !showChart
          ? `Histórico insuficiente: solo hay reservas en ${weeksWithReservations} de ${weeklyDemand.length} semanas. No se extraen conclusiones de tendencia.`
          : `Datos disponibles en ${weeksWithReservations} de ${weeklyDemand.length} semanas; la evolución se muestra con la cobertura existente.`;

  const hasCapacity = metrics.occupancyPct !== null;
  const chartData = weeklyDemand.filter((week) => week.reservations > 0);
  const attentionCounts = metrics.attentionItems.reduce(
    (counts, item) => {
      counts[item.type] += 1;
      return counts;
    },
    { configuration: 0, overlap: 0, full: 0, low_occupancy: 0 }
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              STADIO IA - Monitor
            </h1>
          </div>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Analizamos tus clases, reservas y ocupación para ayudarte a organizar mejor tu actividad deportiva
          </p>
        </div>
        <div className="flex flex-col gap-1 sm:items-end">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
            Periodo
          </span>
          <Select
            value={period}
            onChange={(event) => setPeriod(event.target.value as SportsAnalysisPeriod)}
            className="w-56"
            aria-label="Periodo de análisis"
          >
            {SPORTS_PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <p className="text-[11px] text-stadio-gray dark:text-white/40">{range.label}</p>
        </div>
      </div>

      {metrics.classCount > 0 && (
        <RecommendationsBlock recommendations={recommendations} />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AnalysisMetric
          icon={CalendarDays}
          label="Clases asignadas"
          value={String(metrics.classCount)}
          hint="Asignadas a tu perfil"
        />
        <AnalysisMetric
          icon={Users}
          label="Reservas confirmadas"
          value={String(metrics.reservationCount)}
          hint="Confirmadas en el periodo"
        />
        <AnalysisMetric
          icon={BarChart3}
          label="Ocupación media"
          value={hasCapacity ? `${metrics.occupancyPct}%` : "Sin datos"}
          hint={
            hasCapacity
              ? `${metrics.bookedKnownCapacity} de ${metrics.knownCapacitySeats} plazas con aforo`
              : "No hay aforo máximo configurado"
          }
        />
        <AnalysisMetric
          icon={AlertTriangle}
          label="Requieren atención"
          value={String(metrics.attentionClassCount)}
          hint={
            metrics.attentionClassCount > 0
              ? "Configuración, horarios u ocupación"
              : "Sin incidencias detectadas"
          }
          tone={metrics.attentionClassCount > 0 ? "warning" : "success"}
        />
      </div>

      {metrics.classCount === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin clases asignadas"
              message="No hay clases de pádel o tenis asignadas a tu perfil en este periodo."
            />
          </CardBody>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader
              title="Clases que requieren atención"
              subtitle="Situaciones detectadas con los datos del periodo"
              action={
                <Badge variant={metrics.attentionClassCount > 0 ? "warning" : "success"}>
                  {metrics.attentionClassCount}
                </Badge>
              }
            />
            <CardBody>
              {metrics.attentionItems.length === 0 ? (
                <div className="flex items-start gap-2 rounded-xl border border-green-100 bg-green-50/60 p-3 dark:border-green-900/40 dark:bg-green-950/20">
                  <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-stadio-green" />
                  <div>
                    <p className="text-sm font-bold text-stadio-green">
                      Sin incidencias detectadas
                    </p>
                    <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                      No hay pistas sin asignar, aforos pendientes ni solapamientos en el periodo.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                    {attentionCounts.configuration > 0 && (
                      <span className="rounded-full bg-stadio-amber-bg px-2.5 py-1 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                        Configuración · {attentionCounts.configuration}{" "}
                        {attentionCounts.configuration === 1 ? "clase" : "clases"}
                      </span>
                    )}
                    {attentionCounts.overlap > 0 && (
                      <span className="rounded-full bg-red-100 px-2.5 py-1 text-stadio-red dark:bg-red-950/40 dark:text-red-300">
                        Solapamientos · {attentionCounts.overlap}{" "}
                        {attentionCounts.overlap === 1 ? "par" : "pares"}
                      </span>
                    )}
                    {attentionCounts.full > 0 && (
                      <span className="rounded-full bg-stadio-green-bg px-2.5 py-1 text-stadio-green dark:bg-green-950/30 dark:text-green-300">
                        Completas · {attentionCounts.full}
                      </span>
                    )}
                    {attentionCounts.low_occupancy > 0 && (
                      <span className="rounded-full bg-stadio-gray-light px-2.5 py-1 text-stadio-gray-dark dark:bg-white/10 dark:text-white/60">
                        Ocupación baja · {attentionCounts.low_occupancy}
                      </span>
                    )}
                  </div>
                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {metrics.attentionItems.map((item) => (
                      <AttentionCard key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Ocupación y capacidad"
                subtitle="Calculada solo con clases que tienen aforo configurado"
                action={<BarChart3 size={18} className="text-stadio-gray" />}
              />
              <CardBody>
                {hasCapacity ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-2xl font-extrabold text-stadio-black dark:text-white">
                        {metrics.occupancyPct}%
                      </p>
                      <p className="text-xs text-stadio-gray dark:text-white/50">
                        {metrics.bookedKnownCapacity} reservas sobre{" "}
                        {metrics.knownCapacitySeats} plazas de clases con aforo conocido.
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <MiniStat label="Completas" value={metrics.fullClassCount} />
                      <MiniStat label="Con plazas" value={metrics.availableClassCount} />
                      <MiniStat
                        label="Ocupación baja"
                        value={metrics.lowOccupancyClassCount}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/60 p-3 dark:border-white/10 dark:bg-white/5">
                    <div className="flex items-start gap-2">
                      <Info size={16} className="mt-0.5 shrink-0 text-stadio-gray" />
                      <div>
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          Ocupación no disponible
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-stadio-gray dark:text-white/50">
                          No hay un aforo máximo configurado para las clases del periodo,
                          así que no se muestran porcentajes de ocupación.
                        </p>
                        {(metrics.unlimitedClassCount > 0 ||
                          metrics.capacityPendingClassCount > 0) && (
                          <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/40">
                            {metrics.unlimitedClassCount > 0
                              ? `${metrics.unlimitedClassCount} clases sin límite de plazas`
                              : ""}
                            {metrics.unlimitedClassCount > 0 &&
                            metrics.capacityPendingClassCount > 0
                              ? " · "
                              : ""}
                            {metrics.capacityPendingClassCount > 0
                              ? `${metrics.capacityPendingClassCount} con aforo pendiente de configurar`
                              : ""}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Demanda y comparación"
                subtitle="Reservas confirmadas del periodo"
                action={<TrendingUp size={18} className="text-stadio-gray" />}
              />
              <CardBody>
                {metrics.reservationCount === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-sm text-stadio-gray dark:border-white/15 dark:text-white/50">
                    No hay reservas confirmadas en este periodo.
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2.5">
                      {metrics.demandBySport.map((item) => (
                        <div key={item.sport}>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-stadio-black dark:text-white">
                              {item.name}
                            </span>
                            <span className="text-stadio-gray dark:text-white/50">
                              {item.reservations} reservas · {item.sharePct}%
                            </span>
                          </div>
                          <div className="mt-1 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                            <div
                              className="h-full rounded-full bg-stadio-red"
                              style={{ width: `${item.sharePct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-stadio-gray-light px-3 py-2.5 dark:bg-white/5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                          Mayor demanda
                        </p>
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {metrics.leadingSport?.name ?? "Demanda equilibrada"}
                        </p>
                      </div>
                      <ComparisonDelta
                        hasData={metrics.comparison.hasData}
                        deltaPct={metrics.comparison.deltaPct}
                        current={metrics.reservationCount}
                        previous={metrics.comparison.reservations}
                      />
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Evolución de la demanda"
              subtitle="Reservas confirmadas por semana"
              action={<TrendingUp size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-4">
              {showChart ? (
                <div className="space-y-3">
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={axisTick}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          tick={axisTick}
                          axisLine={false}
                          tickLine={false}
                          width={36}
                          allowDecimals={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value} reservas`, ""]} />
                        <Bar
                          dataKey="reservations"
                          name="Reservas"
                          fill="#d71920"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-[11px] text-stadio-gray dark:text-white/40">
                    {historyMessage}
                  </p>
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-gray-100 bg-stadio-gray-light/60 p-3 dark:border-white/10 dark:bg-white/5">
                  <Info size={16} className="mt-0.5 shrink-0 text-stadio-gray" />
                  <p className="text-xs leading-relaxed text-stadio-gray dark:text-white/50">
                    {historyMessage}
                  </p>
                </div>
              )}

              {metrics.reservationCount > 0 && (
                <DemandBreakdownGrid breakdown={breakdown} />
              )}
            </CardBody>
          </Card>

        </>
      )}
    </div>
  );
}

function RecommendationsBlock({
  recommendations,
}: {
  recommendations: SportsRecommendation[];
}) {
  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-stadio-black to-gray-800 p-5 dark:from-red-900/60 dark:to-stadio-black">
        <div className="flex items-center gap-2 text-white/70">
          <Sparkles size={16} />
          <span className="text-xs font-bold uppercase tracking-wider">
            Recomendaciones · STADIO AI
          </span>
        </div>
        <h2 className="mt-2 text-lg font-extrabold text-white">
          Qué puedes revisar en el periodo
        </h2>
        <p className="mt-1 text-sm text-white/50">
          Interpretaciones basadas en los indicadores y situaciones calculadas.
        </p>
      </div>
      <CardBody className="space-y-2">
        {recommendations.map((recommendation) => (
          <RecommendationCard
            key={recommendation.id}
            recommendation={recommendation}
          />
        ))}
        <p className="pt-1 text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
          Los indicadores y situaciones se calculan con tus clases y reservas.
          STADIO AI no añade cifras que no estén respaldadas por estos datos. Si la
          interpretación de IA no está disponible, los indicadores y avisos siguen
          visibles.
        </p>
      </CardBody>
    </Card>
  );
}

function AnalysisMetric({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
  hint: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const toneClass =
    tone === "warning"
      ? "bg-stadio-amber-bg text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
      : tone === "success"
        ? "bg-stadio-green-bg text-stadio-green dark:bg-green-950/30 dark:text-green-300"
        : "bg-stadio-red/10 text-stadio-red";

  return (
    <Card>
      <CardBody className="p-3 sm:p-4">
        <span className={`grid h-7 w-7 place-items-center rounded-lg sm:h-8 sm:w-8 ${toneClass}`}>
          <Icon size={15} />
        </span>
        <p className="mt-2 text-xl font-extrabold text-stadio-black dark:text-white sm:text-2xl">
          {value}
        </p>
        <p className="text-[10px] font-bold leading-tight text-stadio-black dark:text-white sm:text-xs">
          {label}
        </p>
        <p className="mt-0.5 hidden text-[11px] text-stadio-gray dark:text-white/50 sm:block">
          {hint}
        </p>
      </CardBody>
    </Card>
  );
}

function AttentionCard({ item }: { item: AttentionItem }) {
  const iconColor =
    item.type === "full"
      ? "text-stadio-green"
      : item.type === "low_occupancy"
        ? "text-stadio-amber"
        : "text-stadio-red";
  const Icon = item.type === "full" ? TrendingUp : AlertTriangle;

  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <Icon size={16} className={`mt-0.5 shrink-0 ${iconColor}`} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-stadio-black dark:text-white">
              {item.typeLabel}
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stadio-gray dark:text-white/50">
              <span>
                {SPORT_INFO[item.session.sport].name} · {item.session.category} ·{" "}
                {item.session.level}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={11} /> {formatDateShort(item.session.date)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock size={11} /> {item.session.start}–{item.session.end}
              </span>
            </p>
          </div>
        </div>
        <Badge variant="warning">Revisar</Badge>
      </div>
      <p className="mt-2 text-xs text-stadio-gray-dark dark:text-white/60">{item.detail}</p>
      {item.relatedSession && (
        <p className="mt-1 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
          También coincide con {SPORT_INFO[item.relatedSession.sport].name}{" "}
          {item.relatedSession.start}–{item.relatedSession.end}.
        </p>
      )}
      <p className="mt-1.5 text-xs text-stadio-gray dark:text-white/50">
        <span className="font-bold text-stadio-black dark:text-white">Acción: </span>
        {item.recommendation}
      </p>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-stadio-gray-light px-2.5 py-2 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-extrabold text-stadio-black dark:text-white">
        {value}
      </p>
    </div>
  );
}

function ComparisonDelta({
  hasData,
  deltaPct,
  current,
  previous,
}: {
  hasData: boolean;
  deltaPct: number | null;
  current: number;
  previous: number;
}) {
  if (!hasData || deltaPct === null) {
    return (
      <span className="text-xs text-stadio-gray dark:text-white/50">
        Sin datos comparables
      </span>
    );
  }

  const up = deltaPct >= 0;
  return (
    <div className="text-right">
      <p className={`inline-flex items-center gap-1 text-sm font-extrabold ${up ? "text-stadio-green" : "text-stadio-red"}`}>
        {up ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
        {formatDelta(deltaPct)}
      </p>
      <p className="text-[10px] text-stadio-gray dark:text-white/40">
        {current} vs {previous} reservas
      </p>
    </div>
  );
}

function DemandBreakdownGrid({ breakdown }: { breakdown: DemandBreakdown }) {
  return (
    <div className="space-y-3 border-t border-gray-100 pt-3 dark:border-white/10">
      {breakdown.peakDayTime && (
        <p className="text-xs font-bold text-stadio-black dark:text-white">
          Mayor concentración: {breakdown.peakDayTime.label} ·{" "}
          {breakdown.peakDayTime.count} reservas
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <DemandList title="Días" items={breakdown.byDay} />
        <DemandList title="Franjas horarias" items={breakdown.byTime} />
        <DemandList
          title="Niveles / modalidades"
          items={breakdown.byLevel.slice(0, 5)}
        />
      </div>
    </div>
  );
}

function DemandList({
  title,
  items,
}: {
  title: string;
  items: { label: string; count: number }[];
}) {
  const max = Math.max(...items.map((item) => item.count), 1);

  return (
    <div>
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        {title}
      </p>
      <div className="space-y-1.5">
        {items.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate font-semibold text-stadio-gray-dark dark:text-white/60">
                {item.label}
              </span>
              <span className="shrink-0 font-bold text-stadio-black dark:text-white">
                {item.count}
              </span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
              <div
                className="h-full rounded-full bg-stadio-red/70"
                style={{ width: `${(item.count / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <p className="text-[11px] text-stadio-gray dark:text-white/40">
            Sin datos.
          </p>
        )}
      </div>
    </div>
  );
}

function RecommendationCard({
  recommendation,
}: {
  recommendation: SportsRecommendation;
}) {
  const toneClass =
    recommendation.tone === "warning"
      ? "bg-stadio-amber-bg text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
      : recommendation.tone === "positive"
        ? "bg-stadio-green-bg text-stadio-green dark:bg-green-950/30 dark:text-green-300"
        : "bg-stadio-red/10 text-stadio-red";
  const Icon =
    recommendation.tone === "warning"
      ? AlertTriangle
      : recommendation.tone === "positive"
        ? CheckCircle2
        : Sparkles;

  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex items-start gap-2.5">
        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${toneClass}`}>
          <Icon size={14} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-stadio-black dark:text-white">
            {recommendation.title}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
            {recommendation.why}
          </p>
          <p className="mt-1 text-xs font-semibold text-stadio-gray dark:text-white/50">
            {recommendation.action}
          </p>
        </div>
      </div>
    </div>
  );
}
