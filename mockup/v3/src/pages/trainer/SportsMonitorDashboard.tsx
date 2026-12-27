import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  MapPin,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState, ErrorState } from "../../components/EmptyState";
import { StatCard } from "../../components/StatCard";
import { findEmployeeById } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { useRoles } from "../../features/settings/rolePermissions";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import {
  getPublishedSportSessions,
  useAdminSportsState,
} from "../../features/sports/adminSportsStore";
import { getWeekStart } from "../../features/sports/sportsSchedule";
import { useSportsAttendanceRecords } from "../../features/sports/sportsAttendance";
import {
  buildDashboardSessions,
  getDashboardAttentionItems,
  getDashboardWeekSummary,
  getNextSession,
  getTodayReservationCount,
  getTodaySessions,
  type DashboardSessionStatus,
} from "../../features/sports/sportsDashboard";
import { addLocalDays, formatDateLong, formatDateShort, toLocalDateKey } from "../../utils/date";

const SESSION_STATUS: Record<
  DashboardSessionStatus,
  { label: string; variant: "info" | "warning" | "neutral" }
> = {
  scheduled: { label: "Programada", variant: "info" },
  in_progress: { label: "En curso", variant: "warning" },
  finished: { label: "Finalizada", variant: "neutral" },
};

function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

function classLink(sessionId: string): string {
  return `/trainer/sports-classes?class=${encodeURIComponent(sessionId)}`;
}

function weekRangeLabel(weekStart: Date): string {
  return `${formatDateShort(toLocalDateKey(weekStart))} – ${formatDateShort(
    toLocalDateKey(addLocalDays(weekStart, 5))
  )}`;
}

export function SportsMonitorDashboard() {
  const { trainerEmployeeId, role } = useAuth();
  const roleConfigs = useRoles();
  const reservations = useSportsReservations();
  const sportsState = useAdminSportsState();
  const attendanceRecords = useSportsAttendanceRecords();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainer = findEmployeeById(currentTrainerId);
  const permissions =
    roleConfigs.find((config) => config.id === role)?.permissions ?? [];
  const canViewSports = permissions.includes("deportes.ver_reservas");

  const weekStart = getWeekStart(now);
  const weekStartKey = toLocalDateKey(weekStart);
  const weekEndKey = toLocalDateKey(addLocalDays(weekStart, 5));
  const weekSessions = getPublishedSportSessions(weekStartKey, weekEndKey, sportsState).filter(
    (session) => session.monitorId === currentTrainerId
  );
  const weekInfos = buildDashboardSessions(
    weekSessions,
    reservations,
    attendanceRecords,
    now
  );
  const todayKey = toLocalDateKey(now);
  const todaySessions = getTodaySessions(weekInfos, todayKey);
  const nextSession = getNextSession(todaySessions, now);
  const todayReservations = getTodayReservationCount(todaySessions, reservations);
  const attentionItems = getDashboardAttentionItems(weekInfos, now);
  const weekSummary = getDashboardWeekSummary(
    weekInfos,
    reservations,
    attendanceRecords,
    now
  );

  if (!trainer) {
    return (
      <ErrorState
        title="No se ha podido cargar el dashboard"
        message="No se encontró el perfil del monitor deportivo."
      />
    );
  }

  if (!canViewSports) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="Sin permisos para clases deportivas"
            message="Tu perfil no tiene acceso a las clases y reservas deportivas."
          />
        </CardBody>
      </Card>
    );
  }

  const hasWeekActivity = weekInfos.length > 0;
  const nextMeta = nextSession ? SESSION_STATUS[nextSession.status] : null;
  const nextSport = nextSession ? SPORT_INFO[nextSession.session.sport] : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          ¡{greeting(now)}!
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Este es el resumen de tu actividad deportiva
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Clases hoy"
          value={String(todaySessions.length)}
          description="Sesiones asignadas para hoy"
          icon={<CalendarDays size={19} />}
        />
        <StatCard
          label="Reservas confirmadas"
          value={String(todayReservations)}
          description="En tus clases de hoy"
          icon={<Users size={19} />}
        />
        <StatCard
          label="Por revisar"
          value={String(attentionItems.length)}
          description={
            attentionItems.length === 0
              ? "Todo al día"
              : "Clases o asistencias pendientes"
          }
          icon={<AlertTriangle size={19} />}
        />
      </div>

      {nextSession && nextMeta && nextSport ? (
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-stadio-red to-red-800 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-white/70">
                Próxima clase
              </p>
              {nextSession.status !== "scheduled" && (
                <Badge variant={nextMeta.variant}>{nextMeta.label}</Badge>
              )}
            </div>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-white">
                  {nextSport.name} · {nextSession.session.category}
                </h2>
                <p className="mt-1 text-sm text-white/70">
                  {nextSession.session.level} ·{" "}
                  {formatDateLong(nextSession.session.date)} ·{" "}
                  {nextSession.session.start}–{nextSession.session.end}
                </p>
              </div>
              <Link to={classLink(nextSession.session.id)}>
                <Button variant="secondary" size="sm">
                  Ver clase <ArrowRight size={14} />
                </Button>
              </Link>
            </div>
          </div>
          <CardBody className="grid gap-3 sm:grid-cols-3">
            <InfoTile
              icon={MapPin}
              label="Pista"
              value={
                nextSession.missingCourt
                  ? "Pista por asignar"
                  : nextSession.session.court
              }
              warning={nextSession.missingCourt}
            />
            <InfoTile
              icon={Users}
              label="Participantes"
              value={`${nextSession.booked}/${nextSession.session.capacity ?? "—"}`}
            />
            <InfoTile
              icon={Clock}
              label="Duración"
              value={`${nextSession.session.durationMinutes} min`}
            />
          </CardBody>
          {nextSession.missingCourt && (
            <div className="mx-5 mb-5 flex items-start gap-2 rounded-xl bg-stadio-amber-bg px-3 py-2.5 text-xs font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              Esta clase todavía no tiene una pista asignada. Revísalo con coordinación.
            </div>
          )}
        </Card>
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              title={
                !hasWeekActivity
                  ? "No tienes clases asignadas"
                  : todaySessions.length === 0
                    ? "No tienes clases hoy"
                    : "Has terminado tu actividad de hoy"
              }
              message={
                !hasWeekActivity
                  ? "No hay clases deportivas asignadas a tu perfil esta semana."
                  : todaySessions.length === 0
                    ? "Puedes consultar el resto de tu calendario en Mis clases."
                    : "No quedan clases pendientes para hoy."
              }
            />
            <div className="flex justify-center">
              <Link to="/trainer/sports-classes">
                <Button variant="secondary" size="sm">
                  Ir a Mis clases
                </Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card>
          <CardHeader
            title="Tu actividad de hoy"
            subtitle={formatDateLong(todayKey)}
            action={
              <Link
                to="/trainer/sports-classes"
                className="text-xs font-bold text-stadio-red hover:underline"
              >
                Ver semana
              </Link>
            }
          />
          <CardBody>
            {todaySessions.length === 0 ? (
              <EmptyState
                title="No tienes clases hoy"
                message="Tu agenda deportiva de hoy está vacía."
              />
            ) : (
              <div className="space-y-2">
                {todaySessions.map((info) => {
                  return (
                    <div
                      key={info.session.id}
                      className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-11 w-14 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-xs font-extrabold text-stadio-red">
                          {info.session.start}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stadio-black dark:text-white">
                            {SPORT_INFO[info.session.sport].name} ·{" "}
                            {info.session.category}
                          </p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stadio-gray dark:text-white/50">
                            <span>{info.session.start}–{info.session.end}</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={11} />{" "}
                              {info.missingCourt ? "Pista por asignar" : info.session.court}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users size={11} /> {info.booked}/
                              {info.session.capacity ?? "—"}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                        {info.status !== "scheduled" && (
                          <Badge variant={SESSION_STATUS[info.status].variant}>
                            {SESSION_STATUS[info.status].label}
                          </Badge>
                        )}
                        <Link
                          to={classLink(info.session.id)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
                        >
                          Ver clase <ChevronRight size={13} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Necesita tu atención"
            subtitle="Revisa antes o después de tus clases"
            action={
              <Badge variant={attentionItems.length > 0 ? "warning" : "success"}>
                {attentionItems.length}
              </Badge>
            }
          />
          <CardBody>
            {attentionItems.length === 0 ? (
              <div className="flex items-start gap-2 rounded-xl border border-green-100 bg-green-50/60 p-3 dark:border-green-900/40 dark:bg-green-950/20">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-stadio-green" />
                <div>
                  <p className="text-sm font-bold text-stadio-green">
                    Todo está al día
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                    No tienes cuestiones pendientes para tus clases.
                  </p>
                </div>
              </div>
            ) : (
              <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
                {attentionItems.map((item) => (
                  <AttentionRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Tu actividad esta semana"
          subtitle={weekRangeLabel(weekStart)}
          action={<TrendingUp size={18} className="text-stadio-gray" />}
        />
        <CardBody>
          {!hasWeekActivity ? (
            <EmptyState
              title="Sin actividad esta semana"
              message="No tienes clases deportivas asignadas en esta semana."
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <WeeklyMetric
                  label="Clases impartidas"
                  value={String(weekSummary.classesTaught)}
                />
                <WeeklyMetric
                  label="Reservas confirmadas"
                  value={String(weekSummary.confirmedReservations)}
                />
                <WeeklyMetric
                  label="Asistencias registradas"
                  value={
                    weekSummary.attendanceRegistered > 0
                      ? String(weekSummary.attendanceRegistered)
                      : "Sin registros"
                  }
                />
                <WeeklyMetric
                  label="Asistencia"
                  value={
                    weekSummary.attendancePct === null
                      ? "Sin datos"
                      : `${weekSummary.attendancePct}%`
                  }
                />
              </div>
            </>
          )}
        </CardBody>
      </Card>

    </div>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
  warning = false,
}: {
  icon: typeof MapPin;
  label: string;
  value: string;
  warning?: boolean;
}) {
  return (
    <div className="rounded-xl bg-stadio-gray-light px-3 py-2.5 dark:bg-white/5">
      <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        <Icon size={12} /> {label}
      </p>
      <p
        className={`mt-0.5 text-sm font-bold ${
          warning
            ? "text-amber-700 dark:text-amber-300"
            : "text-stadio-black dark:text-white"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function AttentionRow({
  item,
}: {
  item: ReturnType<typeof getDashboardAttentionItems>[number];
}) {
  const Icon = item.type === "missing_court" ? MapPin : Users;

  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex items-start gap-2">
        <Icon size={15} className="mt-0.5 shrink-0 text-stadio-red" />
        <div className="min-w-0">
          <p className="text-sm font-bold text-stadio-black dark:text-white">
            {item.title}
          </p>
          <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
            {SPORT_INFO[item.session.sport].name} · {item.session.category} ·{" "}
            {formatDateShort(item.session.date)} · {item.session.start}–{item.session.end}
          </p>
          <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
            {item.detail}
          </p>
          <Link
            to={classLink(item.session.id)}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
          >
            {item.actionLabel} <ChevronRight size={13} />
          </Link>
        </div>
      </div>
    </div>
  );
}

function WeeklyMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stadio-gray-light px-3 py-3 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold text-stadio-black dark:text-white">
        {value}
      </p>
    </div>
  );
}


