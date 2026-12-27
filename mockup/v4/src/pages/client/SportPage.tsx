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
import { MembershipRequiredNotice } from "../../components/MembershipSelector";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { addonForSport } from "../../features/membership/membershipConfig";
import { useClientMembership } from "../../features/membership/membershipStore";
import {
  SPORT_INFO,
  SPORTS_CATEGORIES,
  TENNIS_SCHOOL_RATES,
  TENNIS_SCHOOL_SCHEDULE,
} from "../../features/sports/sportsConfig";
import {
  resolveSportLevel,
  sportRatingLabel,
  useSportsLevels,
  validateControlledBooking,
} from "../../features/sports/sportsLevels";
import { useSportsProfile } from "../../features/sports/sportsProfile";
import {
  getClientSexForRules,
  validateCategoryCompatibility,
} from "../../features/sports/sportsCategories";
import {
  createGroupClassReservation,
  useSportsReservations,
} from "../../features/sports/sportsReservations";
import {
  getPublishedSportSessions,
  useAdminSportsState,
} from "../../features/sports/adminSportsStore";
import {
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



export function SportPage({ sport }: { sport: SportType }) {
  const { notify } = useToast();
  const info = SPORT_INFO[sport];
  const Icon = SPORT_ICONS[sport];
  const categories = SPORTS_CATEGORIES[sport];
  const levelConfigs = useSportsLevels(sport);
  const levels = levelConfigs.filter((level) => level.active).map((level) => level.name);
  const client = useCurrentClient();
  const clientSex = getClientSexForRules(client.id);
  const sportsProfile = useSportsProfile(client.id, sport);
  const reservations = useSportsReservations();
  const sportsState = useAdminSportsState();
  const membership = useClientMembership(client.id);
  const requiredAddon = addonForSport(sport);
  const hasAccess = membership.addons.includes(requiredAddon);

  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [category, setCategory] = useState(categories[0] ?? "Todas");
  const [level, setLevel] = useState(levels[0] ?? "Todos");
  const [dayFilter, setDayFilter] = useState<number | "all">("all");
  const [selectedSession, setSelectedSession] = useState<SportSession | null>(null);
  const [confirmError, setConfirmError] = useState("");
  const [lastCreated, setLastCreated] = useState<SportsReservation | null>(null);

  const sessions = useMemo(() => {
    const from = toLocalDateKey(weekStart);
    const to = toLocalDateKey(addLocalDays(weekStart, 5));
    return getPublishedSportSessions(from, to, sportsState).filter(
      (session) =>
        session.sport === sport &&
        (category === "Todas" || session.category === category) &&
        (level === "Todos" || session.level === level)
    );
  }, [sport, weekStart, sportsState, category, level]);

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
    const categoryCheck = validateCategoryCompatibility(
      selectedSession.category,
      clientSex
    );
    if (!categoryCheck.ok) {
      setConfirmError(categoryCheck.message);
      notify(categoryCheck.message, "warning");
      return;
    }
    const levelCheck = validateControlledBooking({
      sport,
      sessionLevel: selectedSession.level,
      profile: sportsProfile,
      levels: levelConfigs,
    });
    if (!levelCheck.ok) {
      setConfirmError(levelCheck.message);
      notify(levelCheck.message, "warning");
      return;
    }

    const result = createGroupClassReservation(selectedSession, client.id, new Date());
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

  if (!hasAccess) {
    return (
      <div className="space-y-5">
        <BackButton />
        <MembershipRequiredNotice addon={requiredAddon} />
      </div>
    );
  }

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
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
              <Trophy size={18} />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                Tu nivel de {info.name.toLowerCase()}
              </p>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {sportsProfile.questionnaireDone
                  ? sportRatingLabel(sport, sportsProfile.rating, levelConfigs)
                  : "Sin nivel todavía"}
              </p>
              <p className="text-[11px] text-stadio-gray dark:text-white/50">
                {sportsProfile.questionnaireDone
                  ? "Puedes repetir el cuestionario o consultar los ajustes de tu entrenador."
                  : "Completa el cuestionario para reservar clases con nivel."}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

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
          <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/50 p-3 dark:border-white/10 dark:bg-white/5">
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-2 dark:border-white/10 dark:bg-white/5">
                <span className="h-4 w-4 shrink-0 rounded border border-gray-300 bg-white dark:border-white/30 dark:bg-white/10" />
                <p className="text-[11px] font-bold text-stadio-black dark:text-white">
                  Disponible
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-stadio-red/30 bg-stadio-red/5 px-2.5 py-2 dark:border-red-900/50 dark:bg-red-950/20">
                <span className="h-4 w-4 shrink-0 rounded border border-stadio-red/40 bg-stadio-red/20" />
                <p className="text-[11px] font-bold text-stadio-black dark:text-white">
                  Completa
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-stadio-gray-light px-2.5 py-2 dark:border-white/15 dark:bg-white/10">
                <span className="h-4 w-4 shrink-0 rounded border border-gray-300 bg-gray-200 dark:border-white/20 dark:bg-white/20" />
                <p className="text-[11px] font-bold text-stadio-black dark:text-white">
                  Nivel no compatible
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-stadio-gray-light px-2.5 py-2 dark:border-white/15 dark:bg-white/10">
                <span className="h-4 w-4 shrink-0 rounded border border-gray-300 bg-gray-200 dark:border-white/20 dark:bg-white/20" />
                <p className="text-[11px] font-bold text-stadio-black dark:text-white">
                  Categoría no compatible
                </p>
              </div>
            </div>
          </div>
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
                        const levelCheck = validateControlledBooking({
                          sport,
                          sessionLevel: session.level,
                          profile: sportsProfile,
                          levels: levelConfigs,
                        });
                        const categoryCheck = validateCategoryCompatibility(
                          session.category,
                          clientSex
                        );
                        const canBook =
                          availability.status === "available" &&
                          levelCheck.ok &&
                          categoryCheck.ok;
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

                        const isFull = availability.status === "full";
                        const cardState = isFull
                          ? "full"
                          : !levelCheck.ok
                            ? "level"
                            : !categoryCheck.ok
                              ? "category"
                              : availability.status !== "available"
                                ? "unavailable"
                                : "available";
                        const buttonLabel =
                          cardState === "full"
                            ? "CLASE COMPLETA"
                            : cardState === "level"
                              ? "NIVEL NO COMPATIBLE"
                              : cardState === "category"
                                ? "CATEGORÍA NO COMPATIBLE"
                                : cardState === "unavailable"
                                  ? availability.status === "started"
                                    ? "CLASE INICIADA"
                                    : "FUERA DE PLAZO"
                                  : "RESERVAR CLASE";
                        const compatibilityMessage = !levelCheck.ok
                          ? levelCheck.message
                          : !categoryCheck.ok
                            ? categoryCheck.message
                            : "";

                        return (
                          <div
                            key={session.id}
                            className={`rounded-xl border p-3 ${
                              cardState === "full"
                                ? "border-stadio-red/40 bg-stadio-red/5 dark:border-red-900/60 dark:bg-red-950/20"
                                : cardState === "level" ||
                                    cardState === "category" ||
                                    cardState === "unavailable"
                                  ? "border-gray-200 bg-stadio-gray-light/60 dark:border-white/10 dark:bg-white/[0.05]"
                                  : "border-gray-100 dark:border-white/10"
                            }`}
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
                            </div>

                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <Badge variant="neutral">{info.name}</Badge>
                              <Badge variant="neutral">{session.category}</Badge>
                              {(() => {
                                const levelConfig = resolveSportLevel(sport, session.level);
                                if (!levelConfig) {
                                  return <Badge variant="info">{session.level}</Badge>;
                                }
                                return (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold text-stadio-black dark:text-white"
                                    style={{
                                      borderColor: `${levelConfig.color}66`,
                                      backgroundColor: `${levelConfig.color}14`,
                                    }}
                                  >
                                    <span
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{ backgroundColor: levelConfig.color }}
                                    />
                                    {session.level}
                                  </span>
                                );
                              })()}
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-stadio-gray dark:text-white/50">
                              <span className="inline-flex items-center gap-1">
                                <Users size={12} /> {capacityLabel}
                              </span>
                              <span className="font-semibold">{priceLabel}</span>
                            </div>

                            {compatibilityMessage && availability.status !== "full" && (
                              <p className="mt-2 rounded-lg bg-stadio-amber-bg px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                                {compatibilityMessage}
                              </p>
                            )}

                            <Button
                              size="sm"
                              variant={canBook ? "primary" : "secondary"}
                              className="mt-2 w-full"
                              disabled={!canBook}
                              onClick={() => openReservation(session)}
                            >
                              {buttonLabel}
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

        {sport === "tennis" && (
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
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Tu nivel</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {sportsProfile.questionnaireDone
                    ? sportRatingLabel(sport, sportsProfile.rating, levelConfigs)
                    : "Sin nivel"}
                </p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-stadio-gray">Nivel máximo de la clase</p>
                <p className="mt-0.5 font-bold text-stadio-black dark:text-white">
                  {selectedSession.level}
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
