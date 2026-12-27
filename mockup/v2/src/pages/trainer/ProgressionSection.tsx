import { Link } from "react-router-dom";
import {
  Activity,
  BarChart3,
  ChevronRight,
  Scale,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Select } from "../../components/Input";
import { EmptyState } from "../../components/EmptyState";
import type { Client } from "../../types";
import type {
  AnalysisConfidence,
  ClientProgressionAnalysis,
} from "../../features/ai/progressionAnalysis";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 10, fill: "#8a8a8a" };

const MONTHS_SHORT = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

function shortDate(iso: string): string {
  const [, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]}`;
}

function confidenceVariant(confidence: AnalysisConfidence): "warning" | "neutral" {
  return confidence === "high" ? "warning" : "neutral";
}

function confidenceText(confidence: AnalysisConfidence): string {
  return confidence === "high" ? "Confianza alta" : confidence === "medium" ? "Confianza media" : "Confianza baja";
}

interface ProgressionSectionProps {
  clients: Client[];
  selectedClientId: string;
  onClientChange: (clientId: string) => void;
  periodWeeks: number;
  onPeriodChange: (weeks: number) => void;
  analysis: ClientProgressionAnalysis | null;
}

export function ProgressionSection({
  clients,
  selectedClientId,
  onClientChange,
  periodWeeks,
  onPeriodChange,
  analysis,
}: ProgressionSectionProps) {
  return (
    <section className="space-y-2">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
            Progresión y equilibrio muscular
          </h2>
          <p className="mt-1 text-xs text-stadio-gray dark:text-white/40">
            Estancamientos, distribución por grupos musculares y evolución corporal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">Datos de demostración</Badge>
          {clients.length > 0 && (
            <Select
              value={selectedClientId}
              onChange={(e) => onClientChange(e.target.value)}
              className="w-44"
              aria-label="Cliente para el análisis"
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
          )}
          <Select
            value={String(periodWeeks)}
            onChange={(e) => onPeriodChange(Number(e.target.value))}
            className="w-36"
            aria-label="Periodo de análisis"
          >
            <option value="4">4 semanas</option>
            <option value="8">8 semanas</option>
            <option value="12">12 semanas</option>
          </Select>
        </div>
      </div>

      {!analysis ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin datos de progresión"
              message="Selecciona un cliente con registros de entrenamiento para ver el análisis."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <StagnationCard analysis={analysis} />
          <MuscleBalanceCard analysis={analysis} />
          <BodyEvolutionCard analysis={analysis} />
        </div>
      )}

      <p className="text-[11px] text-stadio-gray dark:text-white/40">
        Los registros de entrenamiento y medidas de esta sección son datos de demostración.
      </p>
    </section>
  );
}

function StagnationCard({ analysis }: { analysis: ClientProgressionAnalysis }) {
  const { stagnation } = analysis;

  return (
    <Card>
      <CardHeader
        title="Estancamientos"
        subtitle={`${stagnation.evaluatedExercises} ejercicios evaluados`}
        action={<Activity size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-3">
        {stagnation.insufficient ? (
          <p className="rounded-lg border border-gray-100 p-3 text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
            {stagnation.message}
          </p>
        ) : stagnation.findings.length === 0 ? (
          <p className="rounded-lg border border-gray-100 p-3 text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
            {stagnation.message}
          </p>
        ) : (
          stagnation.findings.map((finding) => (
            <div
              key={finding.id}
              className="rounded-lg border border-gray-100 p-3 dark:border-white/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">
                    {finding.exercise}
                  </p>
                  <p className="text-xs text-stadio-gray">
                    {finding.muscle} · {finding.periodLabel}
                  </p>
                </div>
                <Badge variant={confidenceVariant(finding.confidence)}>
                  {confidenceText(finding.confidence)}
                </Badge>
              </div>
              <p className="mt-2 text-xs text-stadio-gray-dark dark:text-white/60">
                {finding.reason}
              </p>
              <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
                {finding.sessions} sesiones · {finding.weeks} semanas
                {finding.avgRir !== null ? ` · RIR medio ${finding.avgRir.toFixed(1)}` : ""}
                {finding.avgRpe !== null ? ` · RPE medio ${finding.avgRpe.toFixed(1)}` : ""}
                {finding.avgRest !== null ? ` · Descanso ${Math.round(finding.avgRest)} s` : ""}
              </p>
              <p className="mt-2 text-xs text-stadio-gray-dark dark:text-white/60">
                <span className="font-semibold">Revisar:</span> {finding.action}
              </p>
            </div>
          ))
        )}
        <Link
          to={`/trainer/clients/${analysis.clientId}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
        >
          Ver ficha <ChevronRight size={13} />
        </Link>
      </CardBody>
    </Card>
  );
}

function MuscleBalanceCard({ analysis }: { analysis: ClientProgressionAnalysis }) {
  const { muscleBalance } = analysis;
  const maxSets = Math.max(...muscleBalance.entries.map((entry) => entry.sets), 1);

  return (
    <Card>
      <CardHeader
        title="Equilibrio muscular"
        subtitle={`${muscleBalance.totalSets} series registradas`}
        action={<BarChart3 size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-3">
        {muscleBalance.entries.length === 0 ? (
          <p className="rounded-lg border border-gray-100 p-3 text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
            Datos insuficientes para analizar el equilibrio muscular.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              {muscleBalance.entries.slice(0, 6).map((entry) => (
                <div key={entry.muscle}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stadio-black dark:text-white">
                      {entry.muscle}
                    </span>
                    <span className="text-stadio-gray">
                      {entry.sets} series · {entry.sharePct}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                    <div
                      className="h-full rounded-full bg-stadio-red"
                      style={{ width: `${(entry.sets / maxSets) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-stadio-gray-dark dark:text-white/60">
              {muscleBalance.finding}
            </p>
            {muscleBalance.limitation && (
              <p className="text-[11px] text-stadio-gray dark:text-white/40">
                {muscleBalance.limitation}
              </p>
            )}
          </>
        )}
        <Link
          to={`/trainer/clients/${analysis.clientId}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
        >
          Ver ficha <ChevronRight size={13} />
        </Link>
      </CardBody>
    </Card>
  );
}

function BodyEvolutionCard({ analysis }: { analysis: ClientProgressionAnalysis }) {
  const { bodyEvolution } = analysis;
  const first = bodyEvolution.first;
  const last = bodyEvolution.last;
  const canShow = bodyEvolution.hasEnoughData && first !== null && last !== null;

  const chartData = bodyEvolution.measurements.map((measurement) => ({
    label: shortDate(measurement.date),
    kg: measurement.weight,
  }));

  return (
    <Card>
      <CardHeader
        title="Peso y medidas"
        subtitle={bodyEvolution.periodLabel}
        action={<Scale size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-3">
        {!canShow ? (
          <p className="rounded-lg border border-gray-100 p-3 text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
            {bodyEvolution.message}
          </p>
        ) : (
          <>
            <div className="h-36">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    tick={axisTick}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                    domain={["auto", "auto"]}
                  />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value} kg`, "Peso"]} />
                  <Line
                    type="monotone"
                    dataKey="kg"
                    stroke="#d71920"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-1 text-xs text-stadio-gray-dark dark:text-white/60">
              <p>
                <span className="font-semibold">Peso:</span> {first.weight.toFixed(1)} →{" "}
                {last.weight.toFixed(1)} kg (
                {bodyEvolution.weightChange! > 0 ? "+" : ""}
                {bodyEvolution.weightChange!.toFixed(1)} kg)
              </p>
              <p>
                <span className="font-semibold">Objetivo registrado:</span>{" "}
                {bodyEvolution.targetWeight.toFixed(1)} kg
              </p>
              {bodyEvolution.waistChange !== null && first.waist !== undefined && last.waist !== undefined && (
                <p>
                  <span className="font-semibold">Cintura:</span> {first.waist.toFixed(1)} →{" "}
                  {last.waist.toFixed(1)} cm (
                  {bodyEvolution.waistChange > 0 ? "+" : ""}
                  {bodyEvolution.waistChange.toFixed(1)} cm)
                </p>
              )}
              {bodyEvolution.leanMassChange !== null && first.leanMass !== undefined && last.leanMass !== undefined && (
                <p>
                  <span className="font-semibold">Masa magra:</span>{" "}
                  {first.leanMass.toFixed(1)} → {last.leanMass.toFixed(1)} kg (
                  {bodyEvolution.leanMassChange > 0 ? "+" : ""}
                  {bodyEvolution.leanMassChange.toFixed(1)} kg)
                </p>
              )}
              <p className="text-stadio-gray">{bodyEvolution.trendLabel}</p>
              {bodyEvolution.trainingRelation && (
                <p className="text-[11px] text-stadio-gray dark:text-white/40">
                  {bodyEvolution.trainingRelation}
                </p>
              )}
            </div>
          </>
        )}
        <Link
          to={`/trainer/clients/${analysis.clientId}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
        >
          Ver ficha <ChevronRight size={13} />
        </Link>
      </CardBody>
    </Card>
  );
}
