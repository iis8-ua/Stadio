import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Dumbbell,
  Info,
  MapPin,
  Trophy,
  Users,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { Select } from "../../components/Input";
import { currentClient } from "../../data/users";
import {
  SPORT_INFO,
  SPORTS_CATEGORIES,
  SPORTS_LEVELS,
  TENNIS_SCHOOL_RATES,
  TENNIS_SCHOOL_SCHEDULE,
  getClassTemplates,
} from "../../features/sports/sportsConfig";
import {
  createGroupClassReservation,
  useSportsReservations,
} from "../../features/sports/sportsReservations";
import {
  generateSessionsForWeek,
  getGroupSessionAvailability,
  getWeekDateKeys,
  getWeekStart,
} from "../../features/sports/sportsSchedule";
import { addLocalDays, formatDateShort, toLocalDateKey } from "../../utils/date";
import { useToast } from "../../hooks/useToast";
import type { SportSession, SportsReservation, SportType } from "../../types";

const SPORT_ICONS: Record<SportType, typeof Trophy> = {
  padel: Trophy,
  tennis: CircleDot,
};

const DAY_LABELS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

function statusLabel(status: "available" | "full" | "started" | "window"): string {
  if (status === "available") return "Disponible";
  if (status === "full") return "Completa";
  return "No reservable";
}

export function SportPage({ sport }: { sport: SportType }) {
  const { notify } = useToast();
  const info = SPORT_INFO[sport];
  const Icon = SPORT_ICONS[sport];
  const categories = SPORTS_CATEGORIES[sport];
  const levels = SPORTS_LEVELS[sport];
  const templates = getClassTemplates(sport);
  const reservations = useSportsReservations();

  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [category, setCategory] = useState(categories[0] ?? "Todas");
  const [level, setLevel] = useState(levels[0] ?? "Todos");
  const [dayFilter, setDayFilter] = useState<number | "all">("all");
  const [selectedSession, setSelectedSession] = useState<SportSession | null>(null);
  const [confirmError, setConfirmError] = useState("");
  const [lastCreated, setLastCreated] = useState<SportsReservation | null>(null);

  const filteredTemplates = templates.filter(
    (template) =>
      (category === "Todas" || template.category === category) &&
      (level === "Todos" || template.level === level)
  );

  const sessions = useMemo(
    () => generateSessionsForWeek(filteredTemplates, weekStart),
    [filteredTemplates, weekStart]
  );

  const weekKeys = getWeekDateKeys(weekStart);
  const weekLabel = `${formatDateShort(weekKeys[0])} – ${formatDateShort(weekKeys[5])}`;
  const todayKey = toLocalDateKey(new Date());

  const sessionsByDay = weekKeys.map((dateKey, index) => ({
    dateKey,
    day: DAY_LABELS[index],
    sessions: sessions
      .filter((session) => session.date === dateKey)
      .sort((a, b) => a.start.localeCompare(b.start)),
  }));

  const visibleDays =
    dayFilter === "all"
      ? sessionsByDay
      : sessionsByDay.filter((_, index) => index === dayFilter);

  const totalAvailable = sessions.filter(
    (session) => getGroupSessionAvailability(session, reservations).status === "available"
  ).length;

  const openReservation = (session: SportSession) => {
    setSelectedSession(session);
    setConfirmError("");
  };

  const confirmReservation = () => {
    if (!selectedSession) return;

    const result = createGroupClassReservation(selectedSession, currentClient.id, new Date());
    if (!result.ok) {
      setConfirmError(result.message);
      notify(result.message, "warning");
      return;
    }

    setSelectedSession(null);
    setConfirmError("");
    setLastCreated(result.reservation);
    notify("Reserva confirmada.", "success");
  };

  const selectedAvailability = selectedSession
    ? getGroupSessionAvailability(selectedSession, reservations)
    : null;

  return (
    <div className="space-y-5">
      <BackButton />

      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stadio-red to-red-900">
        <img
          src={info.image}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
        <div className="relative p-6 sm:p-8">
          <Badge variant="neutral">Adultos</Badge>
          <h1 className="mt-2 flex items-center gap-2 text-3xl font-extrabold text-white">
            <Icon size={26} /> {info.name}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/80">{info.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/client/sports/personal?sport=${sport}`}>
              <Button variant="secondary" size="sm">
                <Dumbbell size={15} /> ENTRENAMIENTOS PERSONALES
              </Button>
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white/80">
              <Clock size={14} /> Clases de {info.groupDuration} min
            </span>
          </div>
        </div>
      </div>

      {lastCreated && (
        <Card className="border-stadio-green/30 bg-green-50/60 dark:bg-green-950/20">
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-stadio-green" />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">Reserva registrada</p>
                <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                  {lastCreated.title} · {formatDateShort(lastCreated.date)} · {lastCreated.start}–{lastCreated.end}
                </p>
              </div>
            </div>
            <Badge variant="success" dot>Confirmada</Badge>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title="CLASES GRUPALES"
          subtitle="Reserva una sesión concreta."
          action={
            <Badge variant={totalAvailable > 0 ? "success" : "neutral"}>
              {totalAvailable} disponibles
            </Badge>
          }
        />
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setWeekStart((current) => addLocalDays(current, -7))}
                className="rounded-lg border border-gray-200 p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:border-white/15 dark:text-white/60 dark:hover:bg-white/10"
                aria-label="Semana anterior"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="min-w-[190px] text-center text-sm font-extrabold text-stadio-black dark:text-white">
                {weekLabel}
              </span>
              <button
                type="button"
                onClick={() => setWeekStart((current) => addLocalDays(current, 7))}
                className="rounded-lg border border-gray-200 p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:border-white/15 dark:text-white/60 dark:hover:bg-white/10"
                aria-label="Semana siguiente"
              >
                <ChevronRight size={18} />
              </button>
              <Button variant="ghost" size="sm" onClick={() => setWeekStart(getWeekStart(new Date()))}>
                HOY
              </Button>
            </div>

            {sport === "padel" ? (
              <div className="flex flex-wrap gap-2">
                <Select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Categoría"
                  className="w-36"
                >
                  <option value="Todas">Todas</option>
                  {categories.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </Select>
                <Select
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  aria-label="Nivel"
                  className="w-36"
                >
                  <option value="Todos">Todos</option>
                  {levels.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </Select>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/50">
                <Info size={14} /> Categorías, niveles y pistas pendientes de confirmar.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setDayFilter("all")}
              aria-pressed={dayFilter === "all"}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                dayFilter === "all"
                  ? "bg-stadio-red text-white"
                  : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-stadio-gray-light/70 dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10"
              }`}
            >
              Todos
            </button>
            {DAY_LABELS.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setDayFilter(index)}
                aria-pressed={dayFilter === index}
                className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  dayFilter === index
                    ? "bg-stadio-red text-white"
                    : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-stadio-gray-light/70 dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
            <Info size={12} /> Solo se pueden reservar sesiones dentro de las próximas 48 horas.
          </p>

          {sessions.length === 0 ? (
            <EmptyState
              title="No hay sesiones"
              message="No hay clases para esta semana con los filtros seleccionados."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleDays.map(({ dateKey, day, sessions: daySessions }) => (
                <Card key={dateKey} className={dateKey === todayKey ? "border-stadio-red/40" : ""}>
                  <CardHeader
                    title={day}
                    subtitle={formatDateShort(dateKey)}
                    action={<Badge variant="neutral">{daySessions.length}</Badge>}
                  />
                  <CardBody className="space-y-2">
                    {daySessions.length === 0 ? (
                      <p className="py-3 text-center text-xs text-stadio-gray dark:text-white/40">
                        Sin sesiones
                      </p>
                    ) : (
                      daySessions.map((session) => {
                        const availability = getGroupSessionAvailability(session, reservations);
                        const canBook = availability.status === "available";
                        const capacityLabel =
                          session.capacity === null
                            ? "Sin límite"
                            : session.capacity === undefined
                              ? "Plazas por confirmar"
                              : `${availability.remaining ?? 0}/${session.capacity} plazas`;
                        const priceLabel =
                          session.price !== undefined
                            ? `${session.price.toLocaleString("es-ES")} €`
                            : "Precio no disponible";

                        return (
                          <div
                            key={session.id}
                            className="rounded-xl border border-gray-100 p-3 dark:border-white/10"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                                  {session.start}–{session.end}
                                </p>
                                <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                                  {session.durationMinutes} min · {session.court}
                                </p>
                              </div>
                              <Badge
                                variant={
                                  availability.status === "available"
                                    ? "success"
                                    : availability.status === "full"
                                      ? "error"
                                      : "neutral"
                                }
                                dot
                              >
                                {statusLabel(availability.status)}
                              </Badge>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <Badge variant="neutral">{info.name}</Badge>
                              <Badge variant="neutral">{session.category}</Badge>
                              <Badge variant="info">{session.level}</Badge>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-stadio-gray dark:text-white/50">
                              <span className="inline-flex items-center gap-1">
                                <Users size={12} /> {capacityLabel}
                              </span>
                              <span className="font-semibold">{priceLabel}</span>
                            </div>

                            <Button
                              size="sm"
                              className="mt-2 w-full"
                              disabled={!canBook}
                              onClick={() => openReservation(session)}
                            >
                              RESERVAR CLASE
                            </Button>
                          </div>
                        );
                      })
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="ENTRENAMIENTOS PERSONALES"
            subtitle="Sesiones de 60 minutos para 1, 2 o 3 personas"
            action={<Dumbbell size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-3">
            <p className="text-sm text-stadio-gray-dark dark:text-white/60">
              Elige entrenador, fecha y hora. También puedes contratar bonos de 4 u 8 sesiones.
            </p>
            <Link to={`/client/sports/personal?sport=${sport}`}>
              <Button className="w-full">
                VER TARIFAS Y DISPONIBILIDAD <ArrowRight size={16} />
              </Button>
            </Link>
          </CardBody>
        </Card>

        {sport === "tennis" ? (
          <Card>
            <CardHeader
              title="ESCUELA DE ADULTOS"
              subtitle={TENNIS_SCHOOL_SCHEDULE}
              action={<CalendarDays size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <span />
                <span className="font-bold text-stadio-gray dark:text-white/50">1 día</span>
                <span className="font-bold text-stadio-gray dark:text-white/50">2 días</span>
                {TENNIS_SCHOOL_RATES.map((rate) => (
                  <div key={rate.label} className="contents">
                    <span className="text-left font-semibold text-stadio-black dark:text-white">
                      {rate.label}
                    </span>
                    <span className="rounded-lg bg-stadio-gray-light py-1 font-bold text-stadio-black dark:bg-white/10 dark:text-white">
                      {rate.oneDay} €
                    </span>
                    <span className="rounded-lg bg-stadio-gray-light py-1 font-bold text-stadio-black dark:bg-white/10 dark:text-white">
                      {rate.twoDays} €
                    </span>
                  </div>
                ))}
              </div>
              <p className="flex items-start gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
                <Info size={12} className="mt-0.5 shrink-0" />
                Tarifas mensuales de escuela. El precio por sesión individual está pendiente de confirmar.
              </p>
            </CardBody>
          </Card>
        ) : (
          <Card>
            <CardHeader
              title="CLASES SIN LÍMITE"
              subtitle="Información oficial de la escuela de adultos"
              action={<Users size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-3">
              <p className="text-sm text-stadio-gray-dark dark:text-white/60">
                Las clases de pádel para adultos son 100% prácticas, de 50 minutos y sin límite de
                participación. Reserva desde la app, entrena y vuelve a reservar cuando quieras.
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
                <MapPin size={12} /> Pistas 3, 5 y 6 según el horario oficial.
              </p>
            </CardBody>
          </Card>
        )}
      </div>

      <Modal
        open={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title="Reservar clase"
      >
        {selectedSession && (
          <div className="space-y-4">
            <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                Clase grupal
              </p>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {info.name} · {selectedSession.category} · {selectedSession.level}
              </p>
              <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                {formatDateShort(selectedSession.date)} · {selectedSession.start}–{selectedSession.end} ·{" "}
                {selectedSession.durationMinutes} min · {selectedSession.court}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Plazas</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {selectedSession.capacity === null
                    ? "Sin límite"
                    : selectedSession.capacity === undefined
                      ? "Por confirmar"
                      : `${selectedAvailability?.remaining ?? 0}/${selectedSession.capacity}`}
                </p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Precio</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {selectedSession.price !== undefined
                    ? `${selectedSession.price.toLocaleString("es-ES")} €`
                    : "No disponible"}
                </p>
              </div>
            </div>

            {confirmError && (
              <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                {confirmError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelectedSession(null)}>
                CANCELAR
              </Button>
              <Button onClick={confirmReservation}>
                RESERVAR CLASE
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
