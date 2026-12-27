import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState, ErrorState } from "../../components/EmptyState";
import { Select } from "../../components/Input";
import { SportsClassDetailModal } from "../../components/sports/SportsClassDetailModal";
import { findEmployeeById } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { SPORTS_CLASS_TEMPLATES, SPORT_INFO } from "../../features/sports/sportsConfig";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import {
  applyFacilityAssignments,
  useSportsFacilityAssignments,
} from "../../features/sports/sportsFacilityAssignments";
import {
  generateSessionsForWeek,
  getWeekDateKeys,
  getWeekStart,
} from "../../features/sports/sportsSchedule";
import {
  getDefaultSelectedDate,
  getSessionOccupancy,
  getSportsWeekSummary,
  matchesSessionState,
  type SessionStateFilter,
  type SessionTimeStatus,
} from "../../features/sports/sportsMonitorData";
import {
  addLocalDays,
  formatDateLong,
  formatDateShort,
  parseLocalDateKey,
  toLocalDateKey,
} from "../../utils/date";
import type { SportSession, SportType, SportsReservation } from "../../types";

const DAY_ABBR = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

const TIME_STATUS: Record<
  SessionTimeStatus,
  { label: string; variant: "info" | "warning" | "neutral" }
> = {
  upcoming: { label: "Próxima", variant: "info" },
  in_progress: { label: "En curso", variant: "warning" },
  finished: { label: "Finalizada", variant: "neutral" },
};

type SportFilter = "all" | SportType;

const SPORT_FILTERS: { value: SportFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "padel", label: "Pádel" },
  { value: "tennis", label: "Tenis" },
];

const STATE_OPTIONS: { value: SessionStateFilter; label: string }[] = [
  { value: "all", label: "Todas las clases" },
  { value: "available", label: "Con plazas" },
  { value: "full", label: "Completas" },
  { value: "attention", label: "Requieren atención" },
];

export function SportsMonitorPage() {
  const { trainerEmployeeId } = useAuth();
  const [searchParams] = useSearchParams();
  const reservations = useSportsReservations();
  const facilityAssignments = useSportsFacilityAssignments();
  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainer = findEmployeeById(currentTrainerId);
  const todayKey = toLocalDateKey(new Date());
  const requestedClassId = searchParams.get("class");

  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [sportFilter, setSportFilter] = useState<SportFilter>("all");
  const [stateFilter, setStateFilter] = useState<SessionStateFilter>("all");
  const [selectedSession, setSelectedSession] = useState<SportSession | null>(null);
  const [dismissedClassId, setDismissedClassId] = useState<string | null>(null);

  const myTemplates = useMemo(
    () =>
      SPORTS_CLASS_TEMPLATES.filter(
        (template) => template.monitorId === currentTrainerId
      ),
    [currentTrainerId]
  );
  const sessions = useMemo(
    () =>
      applyFacilityAssignments(
        generateSessionsForWeek(myTemplates, weekStart),
        facilityAssignments
      ),
    [myTemplates, weekStart, facilityAssignments]
  );
  const weekKeys = useMemo(() => getWeekDateKeys(weekStart), [weekStart]);
  const weekSummary = useMemo(
    () => getSportsWeekSummary(sessions, reservations),
    [sessions, reservations]
  );

  const classesByDate = useMemo(() => {
    const map = new Map<string, SportSession[]>();
    for (const session of sessions) {
      const list = map.get(session.date) ?? [];
      list.push(session);
      map.set(session.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.start.localeCompare(b.start));
    }
    return map;
  }, [sessions]);

  const requestedSession = useMemo(
    () =>
      requestedClassId
        ? sessions.find((session) => session.id === requestedClassId) ?? null
        : null,
    [sessions, requestedClassId]
  );
  const detailSession =
    selectedSession ??
    (requestedSession && requestedClassId !== dismissedClassId
      ? requestedSession
      : null);

  const defaultSelectedDate = useMemo(
    () => getDefaultSelectedDate(weekKeys, sessions, todayKey),
    [weekKeys, sessions, todayKey]
  );
  const activeDate =
    selectedDate && weekKeys.includes(selectedDate) ? selectedDate : defaultSelectedDate;

  if (!trainer) {
    return (
      <ErrorState
        title="No se han podido cargar tus clases"
        message="No se encontró el perfil del monitor deportivo."
      />
    );
  }

  const selectedSessions = classesByDate.get(activeDate) ?? [];
  const filteredSessions = selectedSessions.filter(
    (session) =>
      (sportFilter === "all" || session.sport === sportFilter) &&
      matchesSessionState(session, reservations, stateFilter)
  );

  const weekLabel = `${formatDateShort(weekKeys[0])} – ${formatDateShort(weekKeys[5])}`;
  const currentWeekKey = toLocalDateKey(getWeekStart(new Date()));
  const isCurrentWeek = toLocalDateKey(weekStart) === currentWeekKey;
  const hasActiveFilters = sportFilter !== "all" || stateFilter !== "all";

  const changeWeek = (offset: number) => {
    setWeekStart((current) => addLocalDays(current, offset * 7));
    setSelectedDate(null);
    setSelectedSession(null);
  };

  const goToday = () => {
    setWeekStart(getWeekStart(new Date()));
    setSelectedDate(null);
    setSelectedSession(null);
  };

  const selectDay = (dateKey: string) => {
    setSelectedDate(dateKey);
    setSelectedSession(null);
  };

  const clearFilters = () => {
    setSportFilter("all");
    setStateFilter("all");
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Mis clases
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Gestiona tus clases, consulta los participantes y organiza tu actividad deportiva
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <MetricCard
          icon={CalendarDays}
          label="Clases esta semana"
          value={weekSummary.classCount}
          hint="Asignadas a tu perfil"
        />
        <MetricCard
          icon={Users}
          label="Reservas confirmadas"
          value={weekSummary.confirmedReservations}
          hint="Esta semana"
        />
        <MetricCard
          icon={AlertTriangle}
          label="Requieren atención"
          value={weekSummary.attentionCount}
          hint={
            weekSummary.attentionCount > 0
              ? "Pista o aforo pendiente"
              : "Sin incidencias detectadas"
          }
          tone={weekSummary.attentionCount > 0 ? "warning" : "success"}
        />
      </div>

      <Card>
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
              Semana
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">
              {weekLabel}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => changeWeek(-1)}
              className="rounded-lg border border-gray-200 p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light dark:border-white/15 dark:text-white/60 dark:hover:bg-white/10"
              aria-label="Semana anterior"
            >
              <ChevronLeft size={18} />
            </button>
            <Button variant={isCurrentWeek ? "secondary" : "ghost"} size="sm" onClick={goToday}>
              HOY
            </Button>
            <button
              type="button"
              onClick={() => changeWeek(1)}
              className="rounded-lg border border-gray-200 p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light dark:border-white/15 dark:text-white/60 dark:hover:bg-white/10"
              aria-label="Semana siguiente"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </CardBody>
        <div className="border-t border-gray-100 px-5 py-4 dark:border-white/10">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {weekKeys.map((dateKey, index) => {
              const selected = dateKey === activeDate;
              const isToday = dateKey === todayKey;
              const count = classesByDate.get(dateKey)?.length ?? 0;

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => selectDay(dateKey)}
                  aria-pressed={selected}
                  className={`relative rounded-xl border px-2 py-2 text-left transition-colors ${
                    selected
                      ? "border-stadio-red bg-stadio-red text-white shadow-sm"
                      : isToday
                        ? "border-stadio-red/40 bg-stadio-red/5 hover:border-stadio-red/70 dark:bg-red-950/20"
                        : "border-gray-100 bg-white hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
                  }`}
                >
                  <p
                    className={`text-[10px] font-bold uppercase tracking-wide ${
                      selected ? "text-white/70" : "text-stadio-gray"
                    }`}
                  >
                    {DAY_ABBR[index]}
                  </p>
                  <p
                    className={`text-lg font-extrabold leading-tight ${
                      selected ? "text-white" : "text-stadio-black dark:text-white"
                    }`}
                  >
                    {parseLocalDateKey(dateKey).getDate()}
                  </p>
                  <p
                    className={`text-[10px] font-semibold ${
                      selected ? "text-white/70" : "text-stadio-gray dark:text-white/50"
                    }`}
                  >
                    {count} {count === 1 ? "clase" : "clases"}
                  </p>
                  {isToday && (
                    <span
                      className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${
                        selected ? "bg-white" : "bg-stadio-red"
                      }`}
                      title="Hoy"
                      aria-label="Hoy"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-stadio-black dark:text-white">
              Agenda del día
            </h2>
            <p className="mt-0.5 text-sm text-stadio-gray dark:text-white/50">
              {formatDateLong(activeDate)} · {filteredSessions.length} de{" "}
              {selectedSessions.length} {selectedSessions.length === 1 ? "clase" : "clases"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
              {SPORT_FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setSportFilter(filter.value)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    sportFilter === filter.value
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                  aria-pressed={sportFilter === filter.value}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            <Select
              value={stateFilter}
              onChange={(event) =>
                setStateFilter(event.target.value as SessionStateFilter)
              }
              aria-label="Filtrar por estado de la clase"
              className="w-52"
            >
              {STATE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-stadio-gray-dark hover:text-stadio-red dark:text-white/50"
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </div>

        {sessions.length === 0 ? (
          <Card>
            <CardBody>
              <EmptyState
                title="Sin clases esta semana"
                message="No tienes clases deportivas asignadas para esta semana. Prueba con otra semana."
              />
            </CardBody>
          </Card>
        ) : selectedSessions.length === 0 ? (
          <Card>
            <CardBody>
              <EmptyState
                title="No hay clases este día"
                message="Selecciona otro día de la semana o cambia de semana."
              />
            </CardBody>
          </Card>
        ) : filteredSessions.length === 0 ? (
          <Card>
            <CardBody>
              <EmptyState
                title="Sin clases con estos filtros"
                message="Prueba con otro deporte o cambia el estado de la clase."
              />
              <div className="flex justify-center">
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              </div>
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {filteredSessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                reservations={reservations}
                onOpen={() => setSelectedSession(session)}
              />
            ))}
          </div>
        )}
      </div>

      <SportsClassDetailModal
        session={detailSession}
        reservations={reservations}
        onClose={() => {
          setSelectedSession(null);
          setDismissedClassId(requestedClassId);
        }}
      />
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "neutral",
}: {
  icon: typeof CalendarDays;
  label: string;
  value: number;
  hint: string;
  tone?: "neutral" | "success" | "warning";
}) {
  const iconColor =
    tone === "warning"
      ? "bg-stadio-amber-bg text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
      : tone === "success"
        ? "bg-stadio-green-bg text-stadio-green dark:bg-green-950/30 dark:text-green-300"
        : "bg-stadio-red/10 text-stadio-red";

  return (
    <Card>
      <CardBody className="p-3 sm:p-4">
        <span className={`grid h-7 w-7 place-items-center rounded-lg sm:h-8 sm:w-8 ${iconColor}`}>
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

function SessionCard({
  session,
  reservations,
  onOpen,
}: {
  session: SportSession;
  reservations: SportsReservation[];
  onOpen: () => void;
}) {
  const occupancy = getSessionOccupancy(session, reservations);
  const sport = SPORT_INFO[session.sport];
  const timeStatus = TIME_STATUS[occupancy.timeStatus];
  const court =
    session.court?.trim() && session.court !== "Por asignar"
      ? session.court
      : "Pista por asignar";

  const knownCapacity = typeof session.capacity === "number";
  const participantsLabel = knownCapacity
    ? `${occupancy.booked}/${session.capacity} participantes`
    : `${occupancy.booked} participantes`;

  const occupancyBadge = occupancy.isFull
    ? { label: "Completa", variant: "error" as const }
    : knownCapacity
      ? { label: "Con plazas", variant: "success" as const }
      : occupancy.unlimited
        ? { label: "Sin límite", variant: "neutral" as const }
        : { label: "Aforo pendiente", variant: "warning" as const };

  const visibleAttentionReasons = occupancy.attentionReasons.filter(
    (reason) => reason !== "Aforo por configurar"
  );

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group w-full rounded-2xl border border-gray-100 bg-white p-4 text-left transition-colors hover:border-stadio-red/40 dark:border-white/10 dark:bg-stadio-gray-dark/40"
    >
      <div className="flex gap-3 sm:gap-4">
        <div className="w-[76px] shrink-0 rounded-xl bg-stadio-red/10 px-2 py-3 text-center">
          <p className="text-sm font-extrabold text-stadio-red">{session.start}</p>
          <p className="text-[10px] font-semibold text-stadio-gray dark:text-white/50">
            {session.end}
          </p>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {sport.name} · {session.category}
              </p>
              <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                {session.level}
              </p>
            </div>
            <Badge variant={timeStatus.variant}>{timeStatus.label}</Badge>
          </div>

          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stadio-gray dark:text-white/50">
            <span className="inline-flex items-center gap-1">
              <MapPin size={12} /> {court}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users size={12} /> {participantsLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={12} /> {session.durationMinutes} min
            </span>
          </div>

          {visibleAttentionReasons.length > 0 && (
            <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <AlertTriangle size={12} /> {visibleAttentionReasons.join(" · ")}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Badge variant={occupancyBadge.variant}>{occupancyBadge.label}</Badge>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red group-hover:underline">
              Ver participantes <ChevronRight size={14} />
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}
