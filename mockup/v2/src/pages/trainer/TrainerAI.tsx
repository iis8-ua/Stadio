import { useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { useAuth } from "../../features/auth/authContext";
import { FitnessAI } from "./FitnessAI";
import { SportsMonitorAI } from "./SportsMonitorAI";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Avatar } from "../../components/Avatar";
import { StatCard } from "../../components/StatCard";
import { EmptyState } from "../../components/EmptyState";
import { getCoachAnalysis, type CoachClientInsight } from "../../features/ai/coachAnalysis";
import { getClientProgressionAnalysis } from "../../features/ai/progressionAnalysis";
import { ProgressionSection } from "./ProgressionSection";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";

function adherenceColor(pct: number): string {
  if (pct >= 80) return "bg-stadio-green";
  if (pct >= 55) return "bg-stadio-amber";
  return "bg-stadio-red";
}

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 } as const;

function PersonalTrainerAI() {
  const { trainerEmployeeId } = useAuth();
  const trainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const analysis = useMemo(() => getCoachAnalysis(trainerId), [trainerId]);
  const { priority, indicators, clients: clientInsights, actions: baseActions, hasClients } = analysis;

  const coachClients = useMemo(
    () => clientInsights.map((insight) => insight.client),
    [clientInsights]
  );
  const [selectedClientId, setSelectedClientId] = useState("");
  const [periodWeeks, setPeriodWeeks] = useState(8);
  const selectedClient =
    coachClients.find((client) => client.id === selectedClientId) ?? coachClients[0];

  const progression = useMemo(
    () =>
      selectedClient
        ? getClientProgressionAnalysis(selectedClient, periodWeeks)
        : null,
    [selectedClient, periodWeeks]
  );

  const actions = useMemo(() => {
    const progressionActions = (progression?.actions ?? []).map((action) => ({
      id: action.id,
      title: action.title,
      clientId: action.clientId,
      clientName: action.clientName,
      reason: `${action.finding} ${action.data}`,
      action: action.action,
      priority: action.priority,
      to: action.to,
      linkLabel: action.linkLabel,
    }));
    const all = [...baseActions, ...progressionActions];
    const unique = [...new Map(all.map((action) => [action.id, action])).values()];
    return unique
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
      .slice(0, 3);
  }, [baseActions, progression]);

  const priorityVariant =
    priority.tone === "positive" ? "success" : priority.tone === "warning" ? "warning" : "neutral";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          STADIO AI · Coach
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Prioriza el seguimiento de tus clientes a partir de su planificación y actividad registrada.
        </p>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-stadio-black to-gray-800 p-5 dark:from-red-900/60 dark:to-stadio-black sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-white/70">
              <Sparkles size={16} />
              <span className="text-xs font-bold uppercase tracking-wider">
                Prioridad semanal · STADIO AI
              </span>
            </div>
            <Badge variant={priorityVariant}>
              {priority.tone === "positive"
                ? "Todo al día"
                : priority.tone === "warning"
                  ? "Requiere atención"
                  : "Sin datos"}
            </Badge>
          </div>

          <h2 className="mt-3 text-lg font-extrabold leading-snug text-white sm:text-xl">
            {priority.finding}
          </h2>
          <p className="mt-2 text-sm text-white/60">{priority.why}</p>

          <ul className="mt-3 space-y-1">
            {priority.data.map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-white/70">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold text-white/80">{priority.action}</p>
            <Link to={priority.to}>
              <Button variant="secondary" size="sm">{priority.linkLabel}</Button>
            </Link>
          </div>
          <p className="mt-3 text-[11px] text-white/40">
            Análisis calculado con los datos de planificación, adherencia y actividad disponibles.
          </p>
        </div>
      </Card>

      <section className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
          Resumen de indicadores
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Clientes activos"
            value={String(indicators.activeClients)}
            description="Asignados actualmente"
            icon={<Users size={20} />}
          />
          <StatCard
            label="Adherencia semanal"
            value={indicators.weeklyAdherence === null ? "Sin datos" : `${indicators.weeklyAdherence}%`}
            description={
              indicators.weeklyAdherence === null
                ? "No hay sesiones vencidas con datos"
                : "Sesiones completadas / sesiones ya programadas"
            }
            icon={<Activity size={20} />}
          />
          <StatCard
            label="Sesiones pendientes"
            value={String(indicators.pendingSessions)}
            description="Por planificar esta semana"
            icon={<CalendarDays size={20} />}
          />
          <StatCard
            label="Clientes a revisar"
            value={String(indicators.clientsNeedingReview)}
            description="Sin planificación o sin actividad >7 días"
            icon={<AlertTriangle size={20} />}
          />
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-stadio-gray">
              Seguimiento de clientes
            </h2>
            <p className="mt-1 text-xs text-stadio-gray dark:text-white/40">
              Estado basado en planificación, adherencia y última actividad registrada.
            </p>
          </div>
          <Link to="/trainer/clients" className="text-xs font-bold text-stadio-red hover:underline">
            Ver todos
          </Link>
        </div>

        {!hasClients ? (
          <Card>
            <CardBody>
              <EmptyState
                title="Sin clientes asignados"
                message="Cuando tengas clientes, aquí aparecerá su seguimiento."
              />
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {clientInsights.map((insight) => (
              <ClientTrackingCard key={insight.client.id} insight={insight} />
            ))}
          </div>
        )}
      </section>

      <ProgressionSection
        clients={coachClients}
        selectedClientId={selectedClient?.id ?? ""}
        onClientChange={setSelectedClientId}
        periodWeeks={periodWeeks}
        onPeriodChange={setPeriodWeeks}
        analysis={progression}
      />

      <Card>
        <CardHeader
          title="Acciones recomendadas"
          subtitle="Máximo tres actuaciones prioritarias"
          action={<Target size={18} className="text-stadio-gray" />}
        />
        <CardBody>
          {actions.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              No hay acciones urgentes. Mantén el seguimiento habitual de tus clientes.
            </p>
          ) : (
            <div className="space-y-3">
              {actions.map((action) => (
                <div
                  key={action.id}
                  className="rounded-xl border border-gray-100 p-3.5 dark:border-white/10"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-stadio-black dark:text-white">
                        {action.title}
                      </p>
                      {action.clientName && (
                        <p className="text-xs text-stadio-gray">{action.clientName}</p>
                      )}
                    </div>
                    <Badge
                      variant={
                        action.priority === "high"
                          ? "error"
                          : action.priority === "medium"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {action.priority === "high"
                        ? "Alta"
                        : action.priority === "medium"
                          ? "Media"
                          : "Baja"}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-stadio-gray-dark dark:text-white/60">
                    <span className="font-semibold">Motivo:</span> {action.reason}
                  </p>
                  <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                    <span className="font-semibold">Acción:</span> {action.action}
                  </p>
                  <Link
                    to={action.to}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
                  >
                    {action.linkLabel} <ChevronRight size={13} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function ClientTrackingCard({ insight }: { insight: CoachClientInsight }) {
  const {
    client,
    status,
    statusLabel,
    plannedSessions,
    dueSessions,
    weeklyTarget,
    completedSessions,
    adherencePct,
    lastActivityLabel,
    reviewReason,
  } = insight;

  const statusVariant: "success" | "warning" | "error" =
    status === "good" ? "success" : status === "watch" ? "warning" : "error";

  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar initials={client.initials} color={client.color} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-stadio-black dark:text-white">
                {client.name}
              </p>
              <p className="truncate text-xs text-stadio-gray">{client.goal}</p>
            </div>
          </div>
          <Badge variant={statusVariant} dot>{statusLabel}</Badge>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-stadio-gray-light p-2 dark:bg-white/5">
            <p className="text-stadio-gray">Planificadas</p>
            <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
              {plannedSessions}/{weeklyTarget}
            </p>
          </div>
          <div className="rounded-lg bg-stadio-gray-light p-2 dark:bg-white/5">
            <p className="text-stadio-gray">Completadas</p>
            <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
              {completedSessions === null ? "Sin datos" : completedSessions}
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-stadio-gray">
            <span>Adherencia semanal</span>
            <span>{adherencePct === null ? "Sin datos" : `${adherencePct}%`}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
            <div
              className={`h-full rounded-full ${
                adherencePct === null ? "bg-stadio-gray" : adherenceColor(adherencePct)
              }`}
              style={{ width: `${adherencePct ?? 0}%` }}
            />
          </div>
          {adherencePct !== null && (
            <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
              {completedSessions}/{dueSessions} sesiones vencidas
            </p>
          )}
        </div>

        <p className="text-xs text-stadio-gray">
          Última actividad:{" "}
          <span className="font-semibold text-stadio-gray-dark dark:text-white/70">
            {lastActivityLabel}
          </span>
        </p>

        <p className="rounded-lg border border-amber-100 bg-amber-50/60 px-2.5 py-2 text-xs text-stadio-gray-dark dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-white/60">
          {reviewReason ?? "Sin incidencias detectadas en la planificación semanal."}
        </p>

        <Link
          to={`/trainer/clients/${client.id}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
        >
          Ver ficha <ChevronRight size={13} />
        </Link>
      </CardBody>
    </Card>
  );
}

export function TrainerAI() {
  const { trainerProfile } = useAuth();

  if (trainerProfile === "class_instructor") {
    return <Navigate to="/trainer/dashboard" replace />;
  }
  if (trainerProfile === "fitness_instructor") {
    return <FitnessAI />;
  }
  if (trainerProfile === "sports_monitor") {
    return <SportsMonitorAI />;
  }
  return <PersonalTrainerAI />;
}
