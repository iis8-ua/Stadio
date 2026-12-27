import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { StatCard } from "../../components/StatCard";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Field, Input, Select } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { Pagination } from "../../components/Pagination";
import { SportsSessionDetailModal } from "../../components/sports/SportsSessionDetailModal";
import { SportsLevelsManager } from "../../components/sports/SportsLevelsManager";
import { TournamentsManager } from "../../components/sports/TournamentsManager";
import { CancelSportSessionModal } from "../../components/sports/CancelSportSessionModal";
import { SportSessionCreationWizardModal } from "../../components/admin/SportSessionCreationWizardModal";
import { clients } from "../../data/users";
import {
  findEmployeeById,
  getShiftForDate,
  getSportsMonitors,
} from "../../data/employees";
import { getFacilityDefinition } from "../../features/facilities/facilityConfig";
import { useFacilityReservations } from "../../features/facilities/reservations";
import {
  SPORT_INFO,
  SPORTS,
  SPORTS_CATEGORIES,
} from "../../features/sports/sportsConfig";
import { getSportsLevels, useSportsLevels } from "../../features/sports/sportsLevels";
import { useAuth } from "../../features/auth/authContext";
import {
  getAdminActivities,
  getAdminSportSessionById,
  getAdminSportsSessions,
  getSportSessionEditTargets,
  saveAdminActivity,
  saveAdminSportSession,
  saveAdminSportSessionSeries,
  saveAdminSportSessions,
  setAdminActivityActive,
  useAdminSportsState,
  type AdminSportActivity,
  type AdminSportSession,
  type SportSessionEditScope,
  type SportSessionInput,
} from "../../features/sports/adminSportsStore";
import {
  useSportsReservations,
} from "../../features/sports/sportsReservations";
import { useSportsAttendanceRecords } from "../../features/sports/sportsAttendance";
import {
  getSessionReservations,
} from "../../features/sports/sportsMonitorData";
import { addLocalDays, formatDateLong, formatDateShort, toLocalDateKey } from "../../utils/date";
import { getWeekStart } from "../../features/sports/sportsSchedule";
import { useToast } from "../../hooks/useToast";
import type { SportSession, SportType, SportsReservation } from "../../types";

type Tab = "calendar" | "reservations" | "activities" | "levels" | "tournaments";
type CalendarView = "month" | "week" | "day";
type SessionStatus = "scheduled" | "in_progress" | "finished" | "cancelled";
type Period = "today" | "week" | "month" | "custom";

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const MONTHS_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const CALENDAR_YEARS = [2025, 2026, 2027];
const PERIODS: { value: Period; label: string }[] = [
  { value: "today", label: "Hoy" },
  { value: "week", label: "Esta semana" },
  { value: "month", label: "Este mes" },
  { value: "custom", label: "Periodo personalizado" },
];
const SESSION_STATUS_META: Record<
  SessionStatus,
  { label: string; variant: "info" | "warning" | "success" | "error" | "neutral" }
> = {
  scheduled: { label: "Programada", variant: "info" },
  in_progress: { label: "En curso", variant: "warning" },
  finished: { label: "Finalizada", variant: "neutral" },
  cancelled: { label: "Cancelada", variant: "error" },
};
function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(":").map(Number);
  const total = hours * 60 + mins + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function sessionEnd(session: SportSession): string {
  return session.end ?? addMinutes(session.start, session.durationMinutes);
}

function sessionStatus(session: AdminSportSession, now: Date = new Date()): SessionStatus {
  if (session.cancelled) return "cancelled";
  const start = new Date(`${session.date}T${session.start}:00`);
  const end = new Date(`${session.date}T${sessionEnd(session)}:00`);
  if (now.getTime() < start.getTime()) return "scheduled";
  if (now.getTime() < end.getTime()) return "in_progress";
  return "finished";
}

function periodRange(period: Period, customFrom: string, customTo: string, now: Date): { from: string; to: string } {
  const today = toLocalDateKey(now);
  if (period === "today") return { from: today, to: today };
  if (period === "week") {
    const start = getWeekStart(now);
    return { from: toLocalDateKey(start), to: toLocalDateKey(addLocalDays(start, 5)) };
  }
  if (period === "month") {
    return {
      from: toLocalDateKey(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: toLocalDateKey(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    };
  }
  const from = customFrom || today;
  const to = customTo || from;
  return from <= to ? { from, to } : { from: to, to: from };
}

function activityId(sport: SportType, category: string, level: string, duration: number): string {
  const slug = (value: string) =>
    value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${sport}-${slug(category)}-${slug(level)}-${duration}`;
}

function activityForSession(session: SportSession, activities: AdminSportActivity[]): AdminSportActivity | undefined {
  return activities.find(
    (activity) =>
      activity.id === session.templateId ||
      (activity.sport === session.sport &&
        activity.category === session.category &&
        activity.level === session.level &&
        activity.durationMinutes === session.durationMinutes)
  );
}

function participantsFor(session: SportSession, reservations: SportsReservation[]) {
  return getSessionReservations(session.id, reservations);
}

function occupancyFor(session: SportSession, reservations: SportsReservation[]): number {
  return participantsFor(session, reservations).length;
}

export function AdminSportsPage() {
  const { notify } = useToast();
  const { role } = useAuth();
  const canManageLevels = role === "admin";
  const sportsState = useAdminSportsState();
  const activities = getAdminActivities(sportsState);
  const reservations = useSportsReservations();
  const attendance = useSportsAttendanceRecords();
  const facilityReservations = useFacilityReservations();
  const now = new Date();
  const today = toLocalDateKey(now);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSessionParam = searchParams.get("session");
  const initialSession = initialSessionParam
    ? getAdminSportSessionById(initialSessionParam, sportsState) ?? null
    : null;

  const [tab, setTab] = useState<Tab>("calendar");
  const [calendarView, setCalendarView] = useState<CalendarView>("month");
  const [viewDate, setViewDate] = useState(() =>
    initialSession ? new Date(`${initialSession.date}T12:00:00`) : new Date()
  );
  const [calendarSport, setCalendarSport] = useState<"all" | SportType>("all");
  const [calendarMonitor, setCalendarMonitor] = useState("all");
  const [calendarCourt, setCalendarCourt] = useState("all");
  const [calendarHideCancelled, setCalendarHideCancelled] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    initialSession?.id ?? null
  );
  const [editor, setEditor] = useState<{ sessionId: string } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<AdminSportSession | null>(null);
  const [activityEditor, setActivityEditor] = useState<AdminSportActivity | null>(null);
  const [activityCreateOpen, setActivityCreateOpen] = useState(false);

  const [resPeriod, setResPeriod] = useState<Period>("month");
  const [resFrom, setResFrom] = useState(today);
  const [resTo, setResTo] = useState(today);
  const [resSport, setResSport] = useState<"all" | SportType>("all");
  const [resCategory, setResCategory] = useState("all");
  const [resMonitor, setResMonitor] = useState("all");
  const [resLevel, setResLevel] = useState("all");
  const [resCourt, setResCourt] = useState("all");
  const [resStatus, setResStatus] = useState<"all" | SessionStatus>("all");
  const [resQuery, setResQuery] = useState("");
  const [resPage, setResPage] = useState(1);

  const calendarRange = useMemo(() => {
    if (calendarView === "month") {
      const from = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
      const to = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
      return { from: toLocalDateKey(from), to: toLocalDateKey(to) };
    }
    if (calendarView === "week") {
      const start = getWeekStart(viewDate);
      return { from: toLocalDateKey(start), to: toLocalDateKey(addLocalDays(start, 6)) };
    }
    return { from: toLocalDateKey(viewDate), to: toLocalDateKey(viewDate) };
  }, [calendarView, viewDate]);

  const calendarMonitors = useMemo(
    () => [...new Set(SPORTS.flatMap((sport) => getSportsMonitors(sport).map((monitor) => monitor.id)))],
    []
  );
  const calendarCourts = useMemo(
    () => [...new Set(SPORTS.flatMap((sport) => getFacilityDefinition(sport).resources.map((resource) => resource.name)))].sort(),
    []
  );
  const calendarSessions = useMemo(
    () =>
      getAdminSportsSessions(calendarRange.from, calendarRange.to, sportsState).filter((session) => {
        if (calendarSport !== "all" && session.sport !== calendarSport) return false;
        if (calendarMonitor !== "all" && session.monitorId !== calendarMonitor) return false;
        if (calendarCourt !== "all" && session.court !== calendarCourt) return false;
        if (calendarHideCancelled && session.cancelled) return false;
        return true;
      }),
    [calendarRange, sportsState, calendarSport, calendarMonitor, calendarCourt, calendarHideCancelled]
  );

  const resRange = periodRange(resPeriod, resFrom, resTo, now);
  const reservationSessions = getAdminSportsSessions(resRange.from, resRange.to, sportsState).filter(
    (session) => {
      if (resSport !== "all" && session.sport !== resSport) return false;
      if (resCategory !== "all" && session.category !== resCategory) return false;
      if (resMonitor !== "all" && session.monitorId !== resMonitor) return false;
      if (resLevel !== "all" && session.level !== resLevel) return false;
      if (resCourt !== "all" && session.court !== resCourt) return false;
      if (resStatus !== "all" && sessionStatus(session, now) !== resStatus) return false;
      if (resQuery.trim()) {
        const q = resQuery.trim().toLowerCase();
        return participantsFor(session, reservations).some((reservation) => {
          const client = clients.find((item) => item.id === reservation.ownerId);
          return (client?.name ?? "").toLowerCase().includes(q);
        });
      }
      return true;
    }
  );

  const selectedSession = selectedSessionId
    ? getAdminSportSessionById(selectedSessionId, sportsState) ?? null
    : null;

  const categories = useMemo(
    () => [...new Set(activities.map((activity) => activity.category))].sort(),
    [activities]
  );
  const levels = useMemo(
    () => [...new Set(activities.map((activity) => activity.level))].sort(),
    [activities]
  );
  const courts = useMemo(
    () => [...new Set(activities.flatMap((activity) => getFacilityDefinition(activity.sport).resources.map((resource) => resource.name)))].sort(),
    [activities]
  );
  const monitors = useMemo(
    () => [...new Set(SPORTS.flatMap((sport) => getSportsMonitors(sport).map((monitor) => monitor.id)))],
    []
  );

  const resTotalPages = Math.max(1, Math.ceil(reservationSessions.length / 8));
  const resSafePage = Math.min(resPage, resTotalPages);
  const visibleReservationSessions = reservationSessions.slice((resSafePage - 1) * 8, resSafePage * 8);

  const goCalendar = (delta: number) => {
    if (calendarView === "month") {
      setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + delta, 1));
    } else if (calendarView === "week") {
      setViewDate(addLocalDays(viewDate, delta * 7));
    } else {
      setViewDate(addLocalDays(viewDate, delta));
    }
  };

  const openReservationsFor = (session: AdminSportSession) => {
    setSelectedSessionId(session.id);
    setTab("reservations");
  };

  const closeSessionDetail = () => {
    setSelectedSessionId(null);
    if (searchParams.has("session")) {
      const next = new URLSearchParams(searchParams);
      next.delete("session");
      setSearchParams(next, { replace: true });
    }
  };

  const changeCalendarView = (view: CalendarView) => {
    setCalendarView(view);
  };

  const clearResFilters = () => {
    setResPeriod("month");
    setResFrom(today);
    setResTo(today);
    setResSport("all");
    setResCategory("all");
    setResMonitor("all");
    setResLevel("all");
    setResCourt("all");
    setResStatus("all");
    setResQuery("");
    setResPage(1);
  };

  const activeSessions = reservationSessions.filter((session) => !session.cancelled);
  const scheduledCount = activeSessions.length;
  const confirmedReservations = activeSessions.reduce(
    (total, session) => total + occupancyFor(session, reservations),
    0
  );
  const availablePlaces = activeSessions.reduce((total, session) => {
    const capacity = session.capacity;
    if (typeof capacity !== "number") return total;
    return total + Math.max(0, capacity - occupancyFor(session, reservations));
  }, 0);
  const fullSessions = activeSessions.filter((session) => {
    const capacity = session.capacity;
    return typeof capacity === "number" && capacity > 0 && occupancyFor(session, reservations) >= capacity;
  }).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            {tab === "calendar"
              ? "Deportes"
              : tab === "reservations"
                ? "Reservas deportivas"
                : tab === "levels"
                  ? "Niveles deportivos"
                  : tab === "tournaments"
                    ? "Torneos"
                    : "Actividades deportivas"}
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            {tab === "calendar"
              ? "Gestión de actividades deportivas."
              : tab === "reservations"
                ? "Consulta las inscripciones y los participantes de las sesiones de pádel y tenis."
                : tab === "levels"
                  ? "Configura la escala de niveles de pádel y tenis."
                  : tab === "tournaments"
                    ? "Crea y gestiona los torneos del club para pádel y tenis."
                    : "Configura las actividades deportivas que ofrece el club."}
          </p>
        </div>
        {tab === "calendar" && (
          <Button onClick={() => setCreateOpen(true)}><Plus size={18} /> CREAR SESIÓN</Button>
        )}
        {tab === "activities" && (
          <Button onClick={() => setActivityCreateOpen(true)}><Plus size={18} /> CREAR ACTIVIDAD</Button>
        )}
      </div>

      <div className="flex w-fit items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
        {([
          ["calendar", "CALENDARIO"],
          ["reservations", "RESERVAS"],
          ["activities", "ACTIVIDADES"],
          ...(canManageLevels ? ([["levels", "NIVELES"], ["tournaments", "TORNEOS"]] as const) : []),
        ] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              tab === value
                ? "bg-stadio-red text-white"
                : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "calendar" && (
        <CalendarSection
          view={calendarView}
          onChangeView={changeCalendarView}
          viewDate={viewDate}
          onChangeDate={setViewDate}
          onPrev={() => goCalendar(-1)}
          onNext={() => goCalendar(1)}
          onToday={() => setViewDate(new Date())}
          sport={calendarSport}
          onChangeSport={setCalendarSport}
          monitor={calendarMonitor}
          onChangeMonitor={setCalendarMonitor}
          court={calendarCourt}
          onChangeCourt={setCalendarCourt}
          hideCancelled={calendarHideCancelled}
          onToggleHideCancelled={() => setCalendarHideCancelled((value) => !value)}
          monitors={calendarMonitors}
          courts={calendarCourts}
          sessions={calendarSessions}
          reservations={reservations}
          onSelect={setSelectedSessionId}
        />
      )}

      {tab === "reservations" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Sesiones programadas" value={String(scheduledCount)} icon={<CalendarDays size={20} />} />
            <StatCard label="Reservas confirmadas" value={String(confirmedReservations)} icon={<CheckCircle2 size={20} />} />
            <StatCard label="Plazas disponibles" value={String(availablePlaces)} icon={<Users size={20} />} />
            <StatCard label="Sesiones completas" value={String(fullSessions)} icon={<Trophy size={20} />} />
          </div>

          <Card>
            <CardBody className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="relative self-end xl:col-span-2">
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
                  <Input
                    value={resQuery}
                    onChange={(event) => { setResQuery(event.target.value); setResPage(1); }}
                    placeholder="Buscar por cliente..."
                    aria-label="Buscar participantes por cliente"
                    className="pl-9"
                  />
                </div>
                <Field label="Periodo">
                  <Select
                    value={resPeriod}
                    onChange={(event) => {
                      const period = event.target.value as Period;
                      setResPeriod(period);
                      const range = periodRange(period, resFrom, resTo, now);
                      setResFrom(range.from);
                      setResTo(range.to);
                      setResPage(1);
                    }}
                    aria-label="Filtrar por periodo"
                  >
                    {PERIODS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </Select>
                </Field>
                <Field label="Deporte">
                  <Select value={resSport} onChange={(event) => { setResSport(event.target.value as "all" | SportType); setResPage(1); }} aria-label="Filtrar por deporte">
                    <option value="all">Todos los deportes</option>
                    {SPORTS.map((sport) => <option key={sport} value={sport}>{SPORT_INFO[sport].name}</option>)}
                  </Select>
                </Field>
                <Field label="Actividad">
                  <Select value={resCategory} onChange={(event) => { setResCategory(event.target.value); setResPage(1); }} aria-label="Filtrar por actividad">
                    <option value="all">Todas las actividades</option>
                    {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                  </Select>
                </Field>
                <Field label="Monitor">
                  <Select value={resMonitor} onChange={(event) => { setResMonitor(event.target.value); setResPage(1); }} aria-label="Filtrar por monitor">
                    <option value="all">Todos los monitores</option>
                    {monitors.map((monitorId) => <option key={monitorId} value={monitorId}>{findEmployeeById(monitorId)?.name ?? monitorId}</option>)}
                  </Select>
                </Field>
                <Field label="Nivel">
                  <Select value={resLevel} onChange={(event) => { setResLevel(event.target.value); setResPage(1); }} aria-label="Filtrar por nivel">
                    <option value="all">Todos los niveles</option>
                    {levels.map((level) => <option key={level} value={level}>{level}</option>)}
                  </Select>
                </Field>
                <Field label="Instalación">
                  <Select value={resCourt} onChange={(event) => { setResCourt(event.target.value); setResPage(1); }} aria-label="Filtrar por instalación">
                    <option value="all">Todas las instalaciones</option>
                    {courts.map((court) => <option key={court} value={court}>{court}</option>)}
                  </Select>
                </Field>
                <Field label="Estado de la sesión">
                  <Select value={resStatus} onChange={(event) => { setResStatus(event.target.value as "all" | SessionStatus); setResPage(1); }} aria-label="Filtrar por estado de la sesión">
                    <option value="all">Todos los estados</option>
                    <option value="scheduled">Programada</option>
                    <option value="in_progress">En curso</option>
                    <option value="finished">Finalizada</option>
                    <option value="cancelled">Cancelada</option>
                  </Select>
                </Field>
              </div>
              {resPeriod === "custom" && (
                <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
                  <Field label="Desde"><Input type="date" value={resFrom} onChange={(event) => { setResFrom(event.target.value); setResPage(1); }} /></Field>
                  <Field label="Hasta"><Input type="date" value={resTo} onChange={(event) => { setResTo(event.target.value); setResPage(1); }} /></Field>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
                <p className="text-xs text-stadio-gray">{reservationSessions.length} sesiones en el periodo</p>
                <Button variant="ghost" size="sm" onClick={clearResFilters}>Limpiar filtros</Button>
              </div>
            </CardBody>
          </Card>

          {reservationSessions.length === 0 ? (
            <Card><CardBody><EmptyState title="Sin sesiones deportivas" message="No hay sesiones que coincidan con los filtros seleccionados." /></CardBody></Card>
          ) : (
            <>
              <div className="grid gap-3 lg:grid-cols-2">
                {visibleReservationSessions.map((session) => (
                  <SessionSummaryCard
                    key={session.id}
                    session={session}
                    reservations={reservations}
                    onOpen={() => setSelectedSessionId(session.id)}
                  />
                ))}
              </div>
              <Pagination page={resSafePage} totalPages={resTotalPages} onPageChange={setResPage} />
            </>
          )}
        </>
      )}

      {tab === "activities" && (
        <ActivitiesSection
          activities={activities}
          onEdit={setActivityEditor}
          onToggle={(activity) => setAdminActivityActive(activity.id, !activity.active)}
        />
      )}

      {tab === "levels" && canManageLevels && (
        <SportsLevelsManager
          sports={["padel", "tennis"]}
          title="Escala de niveles"
        />
      )}

      {tab === "tournaments" && canManageLevels && (
        <TournamentsManager
          sports={["padel", "tennis"]}
          role="admin"
          employeeName="Administración"
        />
      )}

      <Modal
        open={editor !== null}
        onClose={() => setEditor(null)}
        title="Editar sesión deportiva"
        size="lg"
      >
        {editor && (
          <SessionEditor
            key={editor.sessionId}
            editing={getAdminSportSessionById(editor.sessionId, sportsState) ?? null}
            activities={activities}
            facilityReservations={facilityReservations}
            onClose={() => setEditor(null)}
            onSaved={() => setEditor(null)}
          />
        )}
      </Modal>

      {createOpen && (
        <SportSessionCreationWizardModal
          activities={activities}
          facilityReservations={facilityReservations}
          onClose={() => setCreateOpen(false)}
          onCreate={(inputs) => {
            const created = saveAdminSportSessions(inputs);
            notify(
              created.length === 1
                ? "Sesión creada."
                : `${created.length} sesiones creadas.`,
              "success"
            );
            setCreateOpen(false);
          }}
        />
      )}

      <SportsSessionDetailModal
        session={selectedSession}
        reservations={reservations}
        attendance={attendance}
        onClose={closeSessionDetail}
        onEdit={() => { if (selectedSession) { setEditor({ sessionId: selectedSession.id }); closeSessionDetail(); } }}
        onCancel={() => { if (selectedSession) setCancelTarget(selectedSession); }}
        onViewParticipants={() => { if (selectedSession) openReservationsFor(selectedSession); }}
      />

      {cancelTarget && (
        <CancelSportSessionModal
          session={cancelTarget}
          monitorId={cancelTarget.monitorId ?? "admin"}
          onClose={() => setCancelTarget(null)}
          onCancelled={() => {
            setCancelTarget(null);
            closeSessionDetail();
          }}
        />
      )}

      <ActivityEditorModal
        key={activityCreateOpen ? "new-activity" : activityEditor?.id ?? "closed-activity"}
        open={activityCreateOpen || activityEditor !== null}
        activity={activityEditor}
        onClose={() => { setActivityCreateOpen(false); setActivityEditor(null); }}
        onSaved={() => { setActivityCreateOpen(false); setActivityEditor(null); }}
      />
    </div>
  );
}

function CalendarSection({
  view,
  onChangeView,
  viewDate,
  onChangeDate,
  onPrev,
  onNext,
  onToday,
  sport,
  onChangeSport,
  monitor,
  onChangeMonitor,
  court,
  onChangeCourt,
  hideCancelled,
  onToggleHideCancelled,
  monitors,
  courts,
  sessions,
  reservations,
  onSelect,
}: {
  view: CalendarView;
  onChangeView: (view: CalendarView) => void;
  viewDate: Date;
  onChangeDate: (date: Date) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  sport: "all" | SportType;
  onChangeSport: (sport: "all" | SportType) => void;
  monitor: string;
  onChangeMonitor: (monitor: string) => void;
  court: string;
  onChangeCourt: (court: string) => void;
  hideCancelled: boolean;
  onToggleHideCancelled: () => void;
  monitors: string[];
  courts: string[];
  sessions: AdminSportSession[];
  reservations: SportsReservation[];
  onSelect: (id: string | null) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPickerOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pickerOpen]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, AdminSportSession[]>();
    for (const session of sessions) {
      const list = map.get(session.date) ?? [];
      list.push(session);
      map.set(session.date, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.start.localeCompare(b.start));
    return map;
  }, [sessions]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const minYear = CALENDAR_YEARS[0];
  const maxYear = CALENDAR_YEARS[CALENDAR_YEARS.length - 1];

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const lead = (new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() + 6) % 7;
  const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const weekStart = getWeekStart(viewDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addLocalDays(weekStart, i));
  const selectedDayKey = toLocalDateKey(viewDate);
  const todayKey = toLocalDateKey(new Date());

  const openSession = (session: AdminSportSession) => onSelect(session.id);

  return (
    <Card>
      <div className="flex flex-col gap-3 rounded-t-2xl p-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
              {(["month", "week", "day"] as CalendarView[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChangeView(item)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                    view === item
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {item === "month" ? "Mes" : item === "week" ? "Semana" : "Día"}
                </button>
              ))}
            </div>
            <button onClick={onPrev} className="rounded-lg p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10" aria-label="Anterior"><ChevronLeft size={20} /></button>
            <button onClick={onNext} className="rounded-lg p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10" aria-label="Siguiente"><ChevronRight size={20} /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative" ref={pickerRef}>
              <button
                type="button"
                onClick={() => setPickerOpen((open) => !open)}
                aria-expanded={pickerOpen}
                aria-haspopup="dialog"
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-bold text-stadio-black outline-none focus:border-stadio-red dark:border-white/10 dark:bg-stadio-black dark:text-white"
              >
                {MONTHS[viewMonth]} {viewYear}
                <ChevronDown
                  size={14}
                  className={`text-stadio-gray transition-transform ${pickerOpen ? "rotate-180" : ""}`}
                />
              </button>

              {pickerOpen && (
                <div
                  role="dialog"
                  aria-label="Seleccionar mes y año"
                  className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-gray-200 bg-white p-3 shadow-xl dark:border-white/15 dark:bg-stadio-black"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeDate(new Date(viewYear - 1, viewMonth, 1))}
                      disabled={viewYear <= minYear}
                      aria-label="Año anterior"
                      className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-30 dark:text-white/60 dark:hover:bg-white/10"
                    >
                      <ChevronsLeft size={17} />
                    </button>
                    <span className="text-sm font-extrabold text-stadio-black dark:text-white">
                      {viewYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeDate(new Date(viewYear + 1, viewMonth, 1))}
                      disabled={viewYear >= maxYear}
                      aria-label="Año siguiente"
                      className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-30 dark:text-white/60 dark:hover:bg-white/10"
                    >
                      <ChevronsRight size={17} />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {MONTHS_SHORT.map((label, index) => {
                      const active = index === viewMonth;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            onChangeDate(new Date(viewYear, index, 1));
                            setPickerOpen(false);
                          }}
                          aria-pressed={active}
                          className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                            active
                              ? "bg-stadio-red text-white"
                              : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <Button variant="secondary" size="sm" onClick={() => { setPickerOpen(false); onToday(); }}>
              HOY
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-full sm:w-44">
              <Select value={sport} onChange={(event) => onChangeSport(event.target.value as "all" | SportType)} aria-label="Filtrar por deporte">
                <option value="all">Todos los deportes</option>
                {SPORTS.map((item) => <option key={item} value={item}>{SPORT_INFO[item].name}</option>)}
              </Select>
            </div>
            <div className="w-full sm:w-44">
              <Select value={monitor} onChange={(event) => onChangeMonitor(event.target.value)} aria-label="Filtrar por monitor">
                <option value="all">Todos los monitores</option>
                {monitors.map((id) => <option key={id} value={id}>{findEmployeeById(id)?.name ?? id}</option>)}
              </Select>
            </div>
            <div className="w-full sm:w-44">
              <Select value={court} onChange={(event) => onChangeCourt(event.target.value)} aria-label="Filtrar por instalación">
                <option value="all">Todas las instalaciones</option>
                {courts.map((name) => <option key={name} value={name}>{name}</option>)}
              </Select>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleHideCancelled}
            aria-pressed={hideCancelled}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              hideCancelled
                ? "border-stadio-red bg-stadio-red/10 text-stadio-red"
                : "border-gray-200 text-stadio-gray-dark hover:bg-stadio-gray-light dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10"
            }`}
          >
            <XCircle size={14} /> {hideCancelled ? "Mostrar canceladas" : "Ocultar canceladas"}
          </button>
        </div>
      </div>

      <CardBody>
        {view === "month" && (
          <div className="overflow-x-auto">
            <div className="grid min-w-[700px] grid-cols-7 gap-1.5">
              {WEEKDAYS.map((day) => <div key={day} className="pb-1 text-center text-xs font-bold uppercase tracking-wide text-stadio-gray">{day}</div>)}
              {cells.map((day, index) => {
                if (!day) return <div key={`empty-${index}`} className="min-h-[100px] rounded-xl border border-transparent" />;
                const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
                const key = toLocalDateKey(date);
                const daySessions = sessionsByDate.get(key) ?? [];
                const sports = [...new Set(daySessions.map((session) => session.sport))];
                const isToday = key === todayKey;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => { onChangeDate(date); onChangeView("day"); }}
                    className={`min-h-[100px] rounded-xl border p-2 text-left transition-colors ${
                      isToday
                        ? "border-stadio-red/60 bg-stadio-red/5 hover:border-stadio-red dark:bg-red-950/20"
                        : "border-gray-100 bg-white hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${isToday ? "text-stadio-red" : "text-stadio-black dark:text-white"}`}>{day}</span>
                      {daySessions.length > 0 && (
                        <span className="text-[10px] font-semibold text-stadio-gray">{daySessions.length} {daySessions.length === 1 ? "sesión" : "sesiones"}</span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {sports.map((item) => (
                        <span key={item} className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${item === "padel" ? "bg-stadio-red/10 text-stadio-red" : "bg-stadio-blue-bg text-stadio-blue dark:bg-blue-950/40 dark:text-blue-300"}`}>
                          {SPORT_INFO[item].name}
                        </span>
                      ))}
                      {daySessions.length > 0 && sports.length === 0 && <span className="text-[10px] text-stadio-gray">Sesiones</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {view === "week" && (
          <div className="overflow-x-auto">
            <div className="grid min-w-[760px] grid-cols-7 gap-1.5">
              {weekDays.map((date) => {
                const key = toLocalDateKey(date);
                const daySessions = sessionsByDate.get(key) ?? [];
                return (
                  <div key={key} className={`min-h-[180px] rounded-xl border p-2 ${key === todayKey ? "border-stadio-red/60 bg-stadio-red/5 dark:bg-red-950/20" : "border-gray-100 bg-white dark:border-white/10 dark:bg-white/5"}`}>
                    <p className="text-xs font-bold text-stadio-black dark:text-white">
                      {date.toLocaleDateString("es-ES", { weekday: "short", day: "numeric" })}
                    </p>
                    <div className="mt-2 max-h-[430px] space-y-1 overflow-y-auto pr-0.5">
                      {daySessions.map((session) => <WeekSessionCard key={session.id} session={session} reservations={reservations} onClick={() => openSession(session)} />)}
                      {daySessions.length === 0 && <p className="text-[10px] text-stadio-gray">Sin sesiones</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === "day" && (
          <div className="space-y-2">
            <p className="text-sm font-bold text-stadio-black dark:text-white">{formatDateLong(selectedDayKey)}</p>
            {sessions.length === 0 ? (
              <EmptyState title="Sin sesiones" message="No hay sesiones deportivas para este día." />
            ) : (
              sessions.map((session) => (
                <SessionSummaryCard key={session.id} session={session} reservations={reservations} onOpen={() => openSession(session)} />
              ))
            )}
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function WeekSessionCard({ session, reservations, onClick }: { session: AdminSportSession; reservations: SportsReservation[]; onClick: () => void }) {
  const booked = occupancyFor(session, reservations);
  const full = typeof session.capacity === "number" && session.capacity > 0 && booked >= session.capacity;
  const monitor = session.monitorId ? findEmployeeById(session.monitorId) : undefined;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full rounded-lg border p-1.5 text-left transition-colors hover:border-stadio-red/50 ${
        session.cancelled
          ? "border-stadio-red/20 bg-stadio-red/5 opacity-70"
          : full
            ? "border-stadio-red/40 bg-stadio-red/10"
            : "border-gray-100 bg-white dark:border-white/10 dark:bg-white/5"
      }`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] font-extrabold text-stadio-red">{session.start}–{sessionEnd(session)}</span>
        {session.cancelled && <span className="text-[9px] font-bold text-stadio-red">Cancelada</span>}
      </div>
      <p className="mt-0.5 truncate text-[10px] font-bold text-stadio-black dark:text-white">{SPORT_INFO[session.sport].name} · {session.level}</p>
      <p className="truncate text-[10px] text-stadio-gray">{monitor?.name ?? "Sin monitor"} · {session.court}</p>
      <p className={`text-[10px] font-semibold ${full ? "text-stadio-red" : "text-stadio-gray"}`}>{booked}/{session.capacity ?? "—"} plazas</p>
    </button>
  );
}

function SessionSummaryCard({ session, reservations, onOpen }: { session: AdminSportSession; reservations: SportsReservation[]; onOpen: () => void }) {
  const booked = occupancyFor(session, reservations);
  const status = sessionStatus(session);
  const full = typeof session.capacity === "number" && session.capacity > 0 && booked >= session.capacity;
  const monitor = session.monitorId ? findEmployeeById(session.monitorId) : undefined;
  return (
    <button type="button" onClick={onOpen} className="w-full rounded-2xl border border-gray-100 bg-white p-4 text-left transition-colors hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-stadio-black dark:text-white">{SPORT_INFO[session.sport].name} · {session.category}</p>
          <p className="mt-0.5 text-xs text-stadio-gray">{session.level} · {formatDateShort(session.date)} · {session.start}–{sessionEnd(session)} · {session.durationMinutes} min</p>
        </div>
        <Badge variant={SESSION_STATUS_META[status].variant}>{SESSION_STATUS_META[status].label}</Badge>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stadio-gray">
        <span className="inline-flex items-center gap-1"><Users size={12} /> {monitor?.name ?? "Sin monitor"}</span>
        <span className="inline-flex items-center gap-1"><MapPin size={12} /> {session.court}</span>
        <span className={full ? "font-bold text-stadio-red" : "font-bold text-stadio-black dark:text-white"}>
          {booked}/{session.capacity ?? "—"} plazas
        </span>
      </div>
    </button>
  );
}

function ActivitiesSection({
  activities,
  onEdit,
  onToggle,
}: {
  activities: AdminSportActivity[];
  onEdit: (activity: AdminSportActivity) => void;
  onToggle: (activity: AdminSportActivity) => void;
}) {
  return (
    <Card>
      <CardHeader title="Actividades deportivas" subtitle={`${activities.length} actividades configuradas`} />
      <CardBody className="space-y-2">
        {activities.length === 0 ? (
          <EmptyState title="Sin actividades configuradas" message="Crea la primera actividad deportiva del club." />
        ) : (
          activities.map((activity) => (
            <div key={activity.id} className="flex flex-col gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{activity.name}</p>
                <p className="mt-0.5 text-xs text-stadio-gray">{SPORT_INFO[activity.sport].name} · {activity.category} · {activity.level} · {activity.durationMinutes} min · Capacidad {activity.capacity ?? "—"}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={activity.active ? "success" : "neutral"} dot>{activity.active ? "Activa" : "Inactiva"}</Badge>
                <Button size="sm" variant="secondary" onClick={() => onEdit(activity)}><Pencil size={14} /> Editar</Button>
                <Button size="sm" variant={activity.active ? "danger" : "secondary"} onClick={() => onToggle(activity)}>
                  {activity.active ? "Desactivar" : "Activar"}
                </Button>
              </div>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}

function SessionEditor({
  editing,
  activities,
  facilityReservations,
  onClose,
  onSaved,
}: {
  editing: AdminSportSession | null;
  activities: AdminSportActivity[];
  facilityReservations: ReturnType<typeof useFacilityReservations>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const activity = editing ? activityForSession(editing, activities) : activities[0];
  const initialSport = editing?.sport ?? activity?.sport ?? "padel";
  const [sport, setSport] = useState<SportType>(initialSport);
  const [activityId, setActivityId] = useState(editing ? "" : activity?.id ?? "");
  const [category, setCategory] = useState(editing?.category ?? activity?.category ?? SPORTS_CATEGORIES[initialSport][0]);
  const [level, setLevel] = useState(
    editing?.level ?? activity?.level ?? getSportsLevels(initialSport)[0]?.name ?? "Iniciación"
  );
  const sportLevels = useSportsLevels(sport);
  const levelChoices = [
    ...new Set([
      ...sportLevels.filter((item) => item.active).map((item) => item.name),
      level,
    ]),
  ].filter(Boolean);
  const [date, setDate] = useState(editing?.date ?? toLocalDateKey(new Date()));
  const [start, setStart] = useState(editing?.start ?? "09:00");
  const [duration, setDuration] = useState(String(editing?.durationMinutes ?? activity?.durationMinutes ?? 60));
  const [monitorId, setMonitorId] = useState(editing?.monitorId ?? getSportsMonitors(sport)[0]?.id ?? "");
  const [court, setCourt] = useState(editing?.court ?? getFacilityDefinition(sport).resources[0]?.name ?? "Por asignar");
  const [capacity, setCapacity] = useState(String(editing?.capacity ?? activity?.capacity ?? 0));
  const [editScope, setEditScope] = useState<SportSessionEditScope>("single");
  const [error, setError] = useState("");

  const availableMonitors = getSportsMonitors(sport);
  const availableCourts = getFacilityDefinition(sport).resources;
  const selectedActivity = activities.find((item) => item.id === activityId);
  const sportsStateSnapshot = useAdminSportsState();
  const end = addMinutes(start, Number(duration) || 0);
  const seriesTargets = editing
    ? getSportSessionEditTargets(editing, "series", sportsStateSnapshot)
    : [];
  const editTargets = editing
    ? getSportSessionEditTargets(editing, editScope, sportsStateSnapshot)
    : [];
  const hasSeries = Boolean(editing?.seriesId && seriesTargets.length > 1);
  const targetIds = new Set(editTargets.map((target) => target.id));

  const applyActivity = (id: string) => {
    setActivityId(id);
    const next = activities.find((item) => item.id === id);
    if (!next) return;
    setSport(next.sport);
    setCategory(next.category);
    setLevel(next.level);
    setDuration(String(next.durationMinutes));
    setCapacity(String(next.capacity ?? 0));
    setMonitorId(getSportsMonitors(next.sport)[0]?.id ?? "");
    setCourt(getFacilityDefinition(next.sport).resources[0]?.name ?? "Por asignar");
  };

  const save = () => {
    const capacityNumber = Number(capacity);
    const durationNumber = Number(duration);
    if (!date || !start || !sessionTitleInput(sport, category, level)) {
      setError("Completa deporte, actividad, nivel, fecha y hora.");
      return;
    }
    if (!Number.isFinite(durationNumber) || durationNumber <= 0) {
      setError("La duración debe ser mayor que cero.");
      return;
    }
    if (!Number.isFinite(capacityNumber) || capacityNumber <= 0) {
      setError("La capacidad debe ser mayor que cero.");
      return;
    }
    if (monitorId && !availableMonitors.some((monitor) => monitor.id === monitorId)) {
      setError("El monitor seleccionado no puede impartir este deporte.");
      return;
    }
    if (!availableCourts.some((resource) => resource.name === court)) {
      setError("La instalación seleccionada no es compatible con este deporte.");
      return;
    }
    const targetDates =
      editing && hasSeries && editScope !== "single"
        ? [...new Set(editTargets.map((target) => target.date))]
        : [date];
    const monitor = findEmployeeById(monitorId);
    for (const targetDate of targetDates) {
      const sameDay = getAdminSportsSessions(targetDate, targetDate, sportsStateSnapshot);
      const conflict = sameDay.find((session) => {
        if (targetIds.has(session.id) || session.cancelled) return false;
        const overlaps = start < session.end && session.start < end;
        return overlaps && (session.monitorId === monitorId || session.court === court);
      });
      if (conflict) {
        setError("El monitor o la instalación ya están ocupados en ese horario.");
        return;
      }
      const facilityConflict = facilityReservations.find(
        (reservation) =>
          reservation.status !== "cancelled" &&
          reservation.date === targetDate &&
          reservation.resourceName === court &&
          start < reservation.end &&
          reservation.start < end
      );
      if (facilityConflict) {
        setError("La instalación tiene una reserva de uso libre en ese horario.");
        return;
      }
      if (monitor) {
        const shift = getShiftForDate(monitor, targetDate);
        if (shift && (start < shift.from || end > shift.to)) {
          setError(`El monitor solo está disponible de ${shift.from} a ${shift.to}.`);
          return;
        }
      }
    }
    const input: SportSessionInput = {
      sport,
      category,
      level,
      date,
      start,
      end,
      durationMinutes: durationNumber,
      monitorId: monitorId || undefined,
      court,
      capacity: capacityNumber,
    };
    if (editing) {
      const count = saveAdminSportSessionSeries(input, editing.id, editScope);
      notify(count > 1 ? `${count} sesiones actualizadas.` : "Sesión actualizada.", "success");
    } else {
      saveAdminSportSession(input);
      notify("Sesión creada.", "success");
    }
    onSaved();
    onClose();
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Actividad">
          <Select value={activityId} onChange={(event) => applyActivity(event.target.value)}>
            <option value="">Selecciona una actividad</option>
            {activities.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{item.name} · {item.level}</option>)}
          </Select>
        </Field>
        <Field label="Deporte">
          <Select value={sport} onChange={(event) => { const next = event.target.value as SportType; setSport(next); setCategory(SPORTS_CATEGORIES[next][0]); setLevel(getSportsLevels(next)[0]?.name ?? "Iniciación"); setCourt(getFacilityDefinition(next).resources[0]?.name ?? "Por asignar"); setMonitorId(getSportsMonitors(next)[0]?.id ?? ""); }}>
            {SPORTS.map((item) => <option key={item} value={item}>{SPORT_INFO[item].name}</option>)}
          </Select>
        </Field>
        <Field label="Categoría">
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {[...new Set([...SPORTS_CATEGORIES[sport], category])].map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
        </Field>
        <Field label="Nivel">
          <Select value={level} onChange={(event) => setLevel(event.target.value)}>
            {levelChoices.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
        </Field>
        <Field label="Fecha">
          <Input
            type="date"
            value={date}
            disabled={hasSeries && editScope !== "single"}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>
        <Field label="Inicio"><Input type="time" value={start} onChange={(event) => setStart(event.target.value)} /></Field>
        <Field label="Duración (min)"><Input type="number" min={1} value={duration} onChange={(event) => setDuration(event.target.value)} /></Field>
        <Field label="Capacidad"><Input type="number" min={1} value={capacity} onChange={(event) => setCapacity(event.target.value)} /></Field>
        <Field label="Monitor">
          <Select value={monitorId} onChange={(event) => setMonitorId(event.target.value)}>
            <option value="">Sin monitor</option>
            {availableMonitors.map((monitor) => <option key={monitor.id} value={monitor.id}>{monitor.name}</option>)}
          </Select>
        </Field>
        <Field label="Instalación">
          <Select value={court} onChange={(event) => setCourt(event.target.value)}>
            {availableCourts.map((resource) => <option key={resource.id} value={resource.name}>{resource.name}</option>)}
          </Select>
        </Field>
      </div>
      {hasSeries && (
        <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">
            Aplicar cambios a
          </p>
          <div className="grid gap-2 sm:grid-cols-3">
            {([
              ["single", "Solo esta sesión"],
              ["following", "Esta y las siguientes"],
              ["series", "Toda la serie"],
            ] as [SportSessionEditScope, string][]).map(([value, label]) => {
              const count =
                editing
                  ? getSportSessionEditTargets(editing, value, sportsStateSnapshot).length
                  : 1;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setEditScope(value)}
                  aria-pressed={editScope === value}
                  className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                    editScope === value
                      ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                      : "border-gray-200 hover:border-stadio-red/40 dark:border-white/10"
                  }`}
                >
                  <span className="block text-xs font-bold text-stadio-black dark:text-white">
                    {label}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-stadio-gray">
                    {count} {count === 1 ? "sesión" : "sesiones"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="rounded-xl bg-stadio-gray-light p-3 text-xs text-stadio-gray dark:bg-white/5">
        <p className="font-bold text-stadio-black dark:text-white">{SPORT_INFO[sport].name} · {category} · {level}</p>
        <p className="mt-1">{date} · {start}–{end} · {court} · {monitorId ? findEmployeeById(monitorId)?.name : "Sin monitor"}</p>
        {selectedActivity && <p className="mt-1">Actividad: {selectedActivity.name}</p>}
      </div>
      {error && <p className="rounded-xl border border-red-100 bg-red-50/70 p-3 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">{error}</p>}
      <Button className="w-full" onClick={save}>{editing ? "GUARDAR CAMBIOS" : "CREAR SESIÓN"}</Button>
    </div>
  );
}

function sessionTitleInput(sport: SportType, category: string, level: string): string {
  return `${sport}-${category}-${level}`;
}

function ActivityEditorModal({
  open,
  activity,
  onClose,
  onSaved,
}: {
  open: boolean;
  activity: AdminSportActivity | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { notify } = useToast();
  const initialSport = activity?.sport ?? "padel";
  const [sport, setSport] = useState<SportType>(initialSport);
  const [name, setName] = useState(activity?.name ?? "");
  const [category, setCategory] = useState(activity?.category ?? SPORTS_CATEGORIES[initialSport][0]);
  const [level, setLevel] = useState(
    activity?.level ?? getSportsLevels(initialSport)[0]?.name ?? "Iniciación"
  );
  const sportLevels = useSportsLevels(sport);
  const levelChoices = [
    ...new Set([
      ...sportLevels.filter((item) => item.active).map((item) => item.name),
      level,
    ]),
  ].filter(Boolean);
  const [duration, setDuration] = useState(String(activity?.durationMinutes ?? 60));
  const [capacity, setCapacity] = useState(String(activity?.capacity ?? 0));
  const [active, setActive] = useState(activity?.active ?? true);
  const [error, setError] = useState("");

  const save = () => {
    if (!name.trim()) { setError("Indica un nombre."); return; }
    const durationNumber = Number(duration);
    const capacityNumber = Number(capacity);
    if (!Number.isFinite(durationNumber) || durationNumber <= 0 || !Number.isFinite(capacityNumber) || capacityNumber <= 0) {
      setError("Duración y capacidad deben ser mayores que cero.");
      return;
    }
    saveAdminActivity({
      id: activity?.id ?? activityId(sport, category, level, durationNumber),
      sport,
      name: name.trim(),
      category,
      level,
      durationMinutes: durationNumber,
      capacity: capacityNumber,
      active,
    });
    notify(activity ? "Actividad actualizada." : "Actividad creada.", "success");
    onSaved();
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={activity ? "Editar actividad" : "Crear actividad"}>
      <div className="space-y-3">
        <Field label="Nombre"><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ej. Pádel adultos" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Deporte"><Select value={sport} onChange={(event) => { const next = event.target.value as SportType; setSport(next); setCategory(SPORTS_CATEGORIES[next][0]); setLevel(getSportsLevels(next)[0]?.name ?? "Iniciación"); }}>{SPORTS.map((item) => <option key={item} value={item}>{SPORT_INFO[item].name}</option>)}</Select></Field>
          <Field label="Capacidad"><Input type="number" min={1} value={capacity} onChange={(event) => setCapacity(event.target.value)} /></Field>
          <Field label="Categoría"><Select value={category} onChange={(event) => setCategory(event.target.value)}>{[...new Set([...SPORTS_CATEGORIES[sport], category])].map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
          <Field label="Nivel"><Select value={level} onChange={(event) => setLevel(event.target.value)}>{levelChoices.map((item) => <option key={item} value={item}>{item}</option>)}</Select></Field>
          <Field label="Duración (min)"><Input type="number" min={1} value={duration} onChange={(event) => setDuration(event.target.value)} /></Field>
          <label className="flex items-center gap-2 pt-6 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
            <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /> Activa
          </label>
        </div>
        {error && <p className="text-xs font-semibold text-stadio-red">{error}</p>}
        <Button className="w-full" onClick={save}>{activity ? "GUARDAR CAMBIOS" : "CREAR ACTIVIDAD"}</Button>
      </div>
    </Modal>
  );
}
