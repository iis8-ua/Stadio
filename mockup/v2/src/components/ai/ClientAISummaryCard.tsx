import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Scale,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardBody } from "../Card";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { useClientProfile } from "../../features/profile/clientProfile";
import { useMeasurements } from "../../features/measurements/measurements";
import { getClientAIAnalysis } from "../../features/ai/clientAnalysis";
import {
  formatVolume,
  formatWeight,
  usePreferences,
} from "../../features/settings/preferences";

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

function formatPct(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

interface Finding {
  id: string;
  icon: LucideIcon;
  title: string;
  value: string;
  description: string;
  period: string;
  tone: "positive" | "warning" | "neutral";
}

export function ClientAISummaryCard() {
  const profile = useClientProfile();
  const measurements = useMeasurements();
  const prefs = usePreferences();

  const analysis = useMemo(
    () => getClientAIAnalysis(profile, 12, measurements),
    [profile, measurements]
  );

  const progressCandidate = useMemo(() => {
    return analysis.progressions
      .filter(
        (progression) =>
          progression.status === "progress" || progression.status === "limited"
      )
      .map((progression) => {
        const weightDelta = progression.metrics.weight.deltaPct;
        const volumeDelta = progression.metrics.volume.deltaPct;
        const repsDelta = progression.metrics.reps.deltaPct;
        const candidates = [
          {
            metric: "weight" as const,
            delta: weightDelta,
          },
          {
            metric: "volume" as const,
            delta: volumeDelta,
          },
          {
            metric: "reps" as const,
            delta: repsDelta,
          },
        ].filter(
          (entry): entry is { metric: "weight" | "volume" | "reps"; delta: number } =>
            entry.delta !== null && entry.delta > 0
        );
        const best = candidates.sort((a, b) => b.delta - a.delta)[0] ?? null;
        return best ? { progression, ...best } : null;
      })
      .filter(
        (
          entry
        ): entry is {
          progression: (typeof analysis.progressions)[number];
          metric: "weight" | "volume" | "reps";
          delta: number;
        } => entry !== null
      )
      .sort((a, b) => {
        if (a.progression.status !== b.progression.status) {
          return a.progression.status === "progress" ? -1 : 1;
        }
        return b.delta - a.delta;
      })[0] ?? null;
  }, [analysis.progressions]);

  const findings: Finding[] = [];

  if (progressCandidate) {
    const { progression, metric, delta } = progressCandidate;
    const change = progression.metrics[metric];
    let description = "";
    if (change.first !== null && change.last !== null) {
      if (metric === "weight") {
        description = `Carga: ${formatWeight(change.first, prefs)} → ${formatWeight(
          change.last,
          prefs
        )} en ${progression.name}.`;
      } else if (metric === "volume") {
        description = `Volumen: ${formatVolume(change.first, prefs)} → ${formatVolume(
          change.last,
          prefs
        )} en ${progression.name}.`;
      } else {
        description = `Repeticiones: ${change.first.toLocaleString("es-ES")} → ${change.last.toLocaleString(
          "es-ES"
        )} en ${progression.name}.`;
      }
    }
    findings.push({
      id: `progress-${progression.name}`,
      icon: TrendingUp,
      title:
        progression.status === "progress"
          ? "Tu progreso destacado"
          : "Progreso limitado",
      value: formatPct(delta),
      description: `${description} Misma rutina: ${progression.routine ?? "contexto único"}.`,
      period: analysis.period.label,
      tone: progression.status === "progress" ? "positive" : "neutral",
    });
  }

  if (
    analysis.recovery.hasData &&
    analysis.recovery.sessions >= 3 &&
    analysis.recovery.weekly.length >= 2
  ) {
    findings.push({
      id: "consistency",
      icon: CalendarDays,
      title: "Tu constancia",
      value: `${analysis.recovery.avgSessionsPerWeek.toFixed(1)}/sem`,
      description: `Has registrado ${analysis.recovery.sessions} sesiones en ${analysis.period.weeks} semanas del periodo.`,
      period: analysis.period.label,
      tone: "neutral",
    });
  }

  const stagnation = analysis.progressions
    .filter((progression) => progression.status === "stagnation")
    .sort((a, b) => b.sessions - a.sessions)[0];

  if (stagnation) {
    findings.push({
      id: `opportunity-${stagnation.name}`,
      icon: AlertTriangle,
      title: "Oportunidad de mejora",
      value: `${stagnation.weeks} sem`,
      description: `Sin mejora clara en ${stagnation.name}. Revisa técnica, descanso y esfuerzo.`,
      period: analysis.period.label,
      tone: "warning",
    });
  } else if (
    analysis.recovery.hasData &&
    analysis.recovery.sessions >= 3 &&
    analysis.planning.targetFrequency > 0 &&
    analysis.recovery.avgSessionsPerWeek < analysis.planning.targetFrequency
  ) {
    findings.push({
      id: "opportunity-frequency",
      icon: AlertTriangle,
      title: "Frecuencia por debajo del objetivo",
      value: `${analysis.recovery.avgSessionsPerWeek.toFixed(1)}/sem`,
      description: `Objetivo del perfil: ${analysis.planning.targetFrequency}/sem. Revisa si tu planificación se ajusta a tu disponibilidad.`,
      period: analysis.period.label,
      tone: "warning",
    });
  } else if (
    analysis.recovery.hasData &&
    analysis.recovery.sessions >= 3 &&
    analysis.recovery.missing.length > 0
  ) {
    findings.push({
      id: "opportunity-recovery-data",
      icon: AlertTriangle,
      title: "Faltan datos de recuperación",
      value: `${analysis.recovery.missing.length} sin registrar`,
      description: "No hay RPE/RIR, descanso entre series, sueño o fatiga para interpretar la carga interna.",
      period: "Historial actual",
      tone: "neutral",
    });
  } else if (
    analysis.recovery.sessions >= 3 &&
    analysis.muscle.hasData &&
    analysis.muscle.lowest
  ) {
    findings.push({
      id: `opportunity-muscle-${analysis.muscle.lowest.muscle}`,
      icon: AlertTriangle,
      title: "Revisa la distribución muscular",
      value: `${analysis.muscle.lowest.sets} series`,
      description: `${analysis.muscle.lowest.muscle} es el grupo con menor volumen relativo. Revisa si encaja con tu objetivo y planificación.`,
      period: analysis.period.label,
      tone: "neutral",
    });
  }

  const situation = [
    {
      label: "Objetivo",
      icon: Target,
      value: profile.goal || "Sin objetivo configurado",
    },
    {
      label: "Peso actual",
      icon: Scale,
      value:
        analysis.body.hasData && analysis.body.currentWeight > 0
          ? formatWeight(analysis.body.currentWeight, prefs)
          : profile.weight > 0
            ? formatWeight(profile.weight, prefs)
            : "Sin datos",
    },
    {
      label: "Peso objetivo",
      icon: Target,
      value:
        profile.targetWeight > 0
          ? formatWeight(profile.targetWeight, prefs)
          : "Sin objetivo configurado",
    },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-stadio-black to-gray-800 p-5 dark:from-red-900/60 dark:to-stadio-black sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white/70">
            <Sparkles size={16} />
            <span className="text-xs font-bold uppercase tracking-wider">STADIO AI</span>
          </div>
          {analysis.period.latestWorkoutDate && (
            <Badge variant="neutral">
              Hasta {formatIsoDate(analysis.period.latestWorkoutDate)}
            </Badge>
          )}
        </div>
        <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
          Tu resumen de progreso
        </p>
        <h2 className="mt-3 text-xl font-extrabold leading-snug text-white">
          Análisis de tu progreso
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/60">
          Hemos analizado tus entrenamientos para identificar tus avances y oportunidades de mejora.
        </p>
      </div>

      <CardBody className="space-y-4">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
            Tu situación actual
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {situation.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5"
                >
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-stadio-gray">
                    <Icon size={12} /> {item.label}
                  </div>
                  <p className="mt-1 text-sm font-extrabold text-stadio-black dark:text-white">
                    {item.value}
                  </p>
                </div>
              );
            })}
          </div>
          {analysis.body.points.length >= 3 && profile.goal && (
            <p className="mt-2 text-[11px] leading-relaxed text-stadio-gray dark:text-white/40">
              {analysis.body.goalNote}
            </p>
          )}
        </div>

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
              Hallazgos destacados
            </p>
            {analysis.period.hasData && (
              <p className="text-[11px] text-stadio-gray dark:text-white/40">
                {analysis.period.label}
              </p>
            )}
          </div>

          {findings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 p-4 text-center dark:border-white/15">
              <p className="text-sm font-bold text-stadio-black dark:text-white">
                Aún no hay suficientes registros
              </p>
              <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                Registra más entrenamientos para que podamos generar hallazgos fiables sobre tu progreso.
              </p>
              <Link
                to="/client/training"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
              >
                Ir a entrenamiento <ArrowRight size={13} />
              </Link>
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                findings.length >= 3
                  ? "sm:grid-cols-3"
                  : findings.length === 2
                    ? "sm:grid-cols-2"
                    : ""
              }`}
            >
              {findings.slice(0, 3).map((finding) => {
                const Icon = finding.icon;
                return (
                  <div
                    key={finding.id}
                    className="flex flex-col rounded-xl border border-gray-100 p-3.5 dark:border-white/10"
                  >
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-lg ${
                        finding.tone === "positive"
                          ? "bg-stadio-green/10 text-stadio-green"
                          : finding.tone === "warning"
                            ? "bg-stadio-amber/10 text-stadio-amber"
                            : "bg-stadio-red/10 text-stadio-red"
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                    <p className="mt-2 text-xs font-bold text-stadio-black dark:text-white">
                      {finding.title}
                    </p>
                    <p className="mt-0.5 text-2xl font-extrabold leading-tight text-stadio-red">
                      {finding.value}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
                      {finding.description}
                    </p>
                    <p className="mt-auto pt-2 text-[10px] font-semibold text-stadio-gray dark:text-white/40">
                      {finding.period}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-gray-100 pt-3 dark:border-white/10">
          <Link to="/client/ai" className="block">
            <Button size="lg" className="w-full">
              Ver análisis completo <ArrowRight size={17} />
            </Button>
          </Link>
          <p className="mt-2 text-center text-[11px] text-stadio-gray dark:text-white/40">
            Consulta tu evolución, el equilibrio muscular y las recomendaciones.
          </p>
        </div>
      </CardBody>
    </Card>
  );
}
