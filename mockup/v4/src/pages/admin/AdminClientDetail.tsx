import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Dumbbell, ShieldCheck, Ticket, UserCheck } from "lucide-react";
import { Badge } from "../../components/Badge";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { Button } from "../../components/Button";
import { ErrorState } from "../../components/EmptyState";
import { ClassDetailModal } from "../../components/ClassDetailModal";
import { CommunityProfileView } from "../../components/community/CommunityProfileView";
import { MembershipBadges, MembershipSelector } from "../../components/MembershipSelector";
import { AccountAccessCard } from "../../components/accounts/AccountAccessCard";
import { PlayerLevelBadge } from "../../components/sports/PlayerLevelBadge";
import { ClientBehaviorCard } from "../../components/sports/ClientBehaviorCard";
import { useClients } from "../../features/clients/clientsStore";
import { findEmployeeById, findEmployeeByName, getPersonalTrainers } from "../../data/employees";
import { resolveGymClasses, classTypes, classSessions, fmtShortDate } from "../../data/classes";
import { useAdminBookings, type AdminBooking, type AdminBookingStatus } from "../../data/adminBookings";
import { useFacilityReservations } from "../../features/facilities/reservations";
import { getActivityLabel } from "../../features/facilities/history";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import { getCommunityUserForClient } from "../../features/community/communityData";
import { buildCommunityWorkouts } from "../../features/community/communityTraining";
import { mergeTrainingHistory, useClientRecordedTrainings } from "../../features/training/trainingLogs";
import {
  assignPersonalTrainer,
  getPersonalTrainerInfo,
  getTrainerLoad,
  PT_MAX_CLIENTS,
  PT_MAX_WEEKLY_SESSIONS,
  removePersonalTrainer,
} from "../../features/trainer/personalTrainer";
import { useToast } from "../../hooks/useToast";
import { useClientMembership } from "../../features/membership/membershipStore";
import type { GymClass } from "../../types";

const selectClass =
  "rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-stadio-black px-2.5 py-1.5 text-xs font-bold text-stadio-black dark:text-white outline-none focus:border-stadio-red";

const bookingVariant = (status: AdminBookingStatus) =>
  status === "Completada"
    ? "success"
    : status === "Finalizada"
      ? "info"
      : "error";

interface ReservationEntry {
  id: string;
  title: string;
  date: string;
  time: string;
  meta: string;
  kind: "Instalación" | "Deporte";
}

const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

interface Period {
  month: number;
  year: number;
}

type ClientPeriod = Period & { clientId: string };

function latestPeriod(entries: { date: string }[]): Period {
  const latest = entries.reduce((max, entry) => (entry.date > max ? entry.date : max), "");
  const [year, month] = latest.split("-").map(Number);
  if (Number.isFinite(year) && Number.isFinite(month)) {
    return { month: month - 1, year };
  }
  const now = new Date();
  return { month: now.getMonth(), year: now.getFullYear() };
}

function availableYears(entries: { date: string }[]): number[] {
  const years = new Set(entries.map((entry) => Number(entry.date.slice(0, 4))));
  years.add(new Date().getFullYear());
  return [...years].filter(Number.isFinite).sort((a, b) => b - a);
}

function inPeriod(date: string, period: Period): boolean {
  return date.startsWith(`${period.year}-${String(period.month + 1).padStart(2, "0")}`);
}

function PeriodSelector({
  period,
  years,
  label,
  onChange,
}: {
  period: Period;
  years: number[];
  label: string;
  onChange: (period: Period) => void;
}) {
  const allYears = [...new Set([period.year, ...years])].sort((a, b) => b - a);
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <select
        value={period.month}
        onChange={(event) => onChange({ ...period, month: Number(event.target.value) })}
        aria-label={`Mes de ${label}`}
        className={selectClass}
      >
        {MONTHS.map((month, index) => (
          <option key={month} value={index}>{month}</option>
        ))}
      </select>
      <select
        value={period.year}
        onChange={(event) => onChange({ ...period, year: Number(event.target.value) })}
        aria-label={`Año de ${label}`}
        className={selectClass}
      >
        {allYears.map((year) => (
          <option key={year} value={year}>{year}</option>
        ))}
      </select>
    </div>
  );
}

export function AdminClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const membership = useClientMembership(id ?? "");
  const clientList = useClients();
  const c = clientList.find((x) => x.id === id);
  const showPadelLevel = membership.addons.includes("padel");
  const showTennisLevel = membership.addons.includes("tennis");
  const hasSportLevel = showPadelLevel || showTennisLevel;
  const bookings = useAdminBookings();
  const facilityReservations = useFacilityReservations();
  const sportsReservations = useSportsReservations();
  const gymClasses = useMemo(() => resolveGymClasses(classTypes, classSessions), []);
  const classById = useMemo(() => new Map(gymClasses.map((g) => [g.id, g])), [gymClasses]);
  const clientBookings = useMemo(
    () =>
      bookings
        .filter((booking) => booking.clientId === c?.id)
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            b.time.localeCompare(a.time)
        ),
    [bookings, c?.id]
  );
  const reservationEntries = useMemo<ReservationEntry[]>(() => {
    const facilities: ReservationEntry[] = facilityReservations
      .filter((reservation) => reservation.ownerId === c?.id)
      .map((reservation) => ({
        id: `facility-${reservation.id}`,
        title: getActivityLabel(reservation),
        date: reservation.date,
        time: `${reservation.start}–${reservation.end}`,
        meta: `${reservation.durationMinutes} min${reservation.price !== undefined ? ` · ${reservation.price.toLocaleString("es-ES")} €` : ""}`,
        kind: "Instalación",
      }));

    const sports: ReservationEntry[] = sportsReservations
      .filter((reservation) => reservation.ownerId === c?.id)
      .map((reservation) => {
        const details = [
          reservation.court,
          reservation.trainerName,
          reservation.durationMinutes ? `${reservation.durationMinutes} min` : "",
        ].filter(Boolean);
        return {
          id: `sports-${reservation.id}`,
          title: reservation.title,
          date: reservation.date,
          time: `${reservation.start}–${reservation.end}`,
          meta: details.join(" · "),
          kind: "Deporte",
        };
      });

    return [...facilities, ...sports].sort(
      (a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)
    );
  }, [facilityReservations, sportsReservations, c?.id]);
  const [detailClass, setDetailClass] = useState<GymClass | null>(null);
  const [trainerSelect, setTrainerSelect] = useState("");
  const [, setPtTick] = useState(0);
  const [classPeriodSelection, setClassPeriodSelection] = useState<ClientPeriod | null>(null);
  const [reservationPeriodSelection, setReservationPeriodSelection] = useState<ClientPeriod | null>(null);
  const [reservationVisible, setReservationVisible] = useState(8);
  const recordedWorkouts = useClientRecordedTrainings(c?.id ?? "");

  if (!c) return <ErrorState title="Cliente no encontrado" />;

  const classPeriod = classPeriodSelection?.clientId === c.id
    ? classPeriodSelection
    : latestPeriod(clientBookings);
  const reservationPeriod = reservationPeriodSelection?.clientId === c.id
    ? reservationPeriodSelection
    : latestPeriod(reservationEntries);
  const classYears = availableYears(clientBookings);
  const reservationYears = availableYears(reservationEntries);
  const classBookingsInPeriod = clientBookings.filter((booking) => inPeriod(booking.date, classPeriod));
  const reservationEntriesInPeriod = reservationEntries.filter((entry) => inPeriod(entry.date, reservationPeriod));
  const classPeriodLabel = `${MONTHS[classPeriod.month]} ${classPeriod.year}`;
  const reservationPeriodLabel = `${MONTHS[reservationPeriod.month]} ${reservationPeriod.year}`;

  const profile = getCommunityUserForClient(c);
  const workouts = mergeTrainingHistory(buildCommunityWorkouts(c.id), recordedWorkouts);
  const personalTrainers = getPersonalTrainers();
  const hasPtSubscription = membership.addons.includes("pt");
  const pt = getPersonalTrainerInfo(c.id);
  const personalTrainer = pt.trainerId ? findEmployeeById(pt.trainerId) : undefined;
  const trainerLoads = new Map(
    personalTrainers.map((trainer) => [trainer.id, getTrainerLoad(trainer.id)])
  );
  const selectedTrainerLoad = trainerSelect ? trainerLoads.get(trainerSelect) : undefined;

  const assignTrainer = () => {
    if (!trainerSelect) return;
    assignPersonalTrainer(c.id, trainerSelect);
    setTrainerSelect("");
    setPtTick((t) => t + 1);
    notify("Entrenador personal asignado");
  };

  const removeTrainer = () => {
    removePersonalTrainer(c.id);
    setPtTick((t) => t + 1);
    notify("Entrenador personal quitado", "info");
  };

  const trainerLink = (name: string) => {
    const employee = findEmployeeByName(name);
    if (!employee) return <span>{name}</span>;
    return (
      <button
        type="button"
        onClick={() => navigate(`/admin/employees/${employee.id}`)}
        className="font-semibold text-stadio-red hover:underline"
      >
        {name}
      </button>
    );
  };

  const openClass = (booking: AdminBooking) => {
    const gymClass = classById.get(booking.classId);
    if (gymClass) setDetailClass(gymClass);
  };

  const membershipSection = (
    <Card>
      <CardHeader
        title="TIPO DE SOCIO"
        action={<ShieldCheck size={18} className="text-stadio-gray" />}
      />
      <CardBody>
        <MembershipSelector
          addons={membership.addons}
          onToggle={() => undefined}
          readOnly
        />
      </CardBody>
    </Card>
  );

  const personalTrainerSection = (
    <Card>
      <CardHeader
        title="ENTRENADOR PERSONAL"
        subtitle="Seguimiento personalizado para clientes con complemento PT"
        action={<UserCheck size={18} className="text-stadio-gray" />}
      />
      <CardBody>
        <div className="space-y-3">
          {!hasPtSubscription && (
            <p className="rounded-xl border border-amber-100 bg-stadio-amber-bg px-3 py-2 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
              Activa el complemento <strong>Personal Trainer (PT)</strong> en el tipo de socio
              para asignar un entrenador de seguimiento.
            </p>
          )}
          {personalTrainer ? (
            <div className="flex flex-col gap-3 rounded-xl border border-gray-100 dark:border-white/10 p-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => navigate(`/admin/employees/${personalTrainer.id}`)}
                className="flex items-center gap-3 text-left"
                title="Ver ficha del entrenador"
              >
                <ProfileAvatar
                  kind="employee"
                  id={personalTrainer.id}
                  initials={personalTrainer.initials}
                  size="md"
                />
                <div>
                  <p className="text-sm font-bold text-stadio-black hover:text-stadio-red dark:text-white">
                    {personalTrainer.name}
                  </p>
                  <p className="text-xs text-stadio-gray dark:text-white/50">
                    {personalTrainer.email} · {personalTrainer.phone}
                  </p>
                  {pt.since && (
                    <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                      Asignado desde {pt.since}
                    </p>
                  )}
                </div>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <Badge variant="success" dot>Asignado</Badge>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-stadio-gray dark:text-white/50">
                Sin entrenador personal asignado.
              </p>
              <Badge variant="neutral" dot>Sin asignar</Badge>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={trainerSelect}
              onChange={(event) => setTrainerSelect(event.target.value)}
              aria-label="Entrenador personal"
              disabled={!hasPtSubscription}
              className={`${selectClass} disabled:cursor-not-allowed disabled:opacity-60`}
            >
              <option value="">Selecciona entrenador…</option>
              {personalTrainers.map((trainer) => {
                const load = trainerLoads.get(trainer.id);
                return (
                  <option key={trainer.id} value={trainer.id}>
                    {trainer.name}
                    {load
                      ? ` · ${load.clients}/${PT_MAX_CLIENTS} clientes · ${load.weeklySessions}/${PT_MAX_WEEKLY_SESSIONS} sesiones`
                      : ""}
                  </option>
                );
              })}
            </select>
            <Button
              size="sm"
              onClick={assignTrainer}
              disabled={!trainerSelect || !hasPtSubscription}
            >
              {personalTrainer ? "CAMBIAR" : "ASIGNAR"}
            </Button>
            {personalTrainer && (
              <Button variant="danger" size="sm" onClick={removeTrainer}>
                QUITAR
              </Button>
            )}
          </div>
          {selectedTrainerLoad?.overloaded && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Badge variant="warning" dot>Sobreasignado</Badge>
              Este entrenador supera la carga recomendada. Puedes asignarlo igualmente o elegir otro.
            </p>
          )}
        </div>
      </CardBody>
    </Card>
  );

  const classesSection = (
    <Card>
      <CardHeader
        title="CLASES"
        subtitle={`${classBookingsInPeriod.length} ${classBookingsInPeriod.length === 1 ? "clase reservada" : "clases reservadas"}`}
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <PeriodSelector
              period={classPeriod}
              years={classYears}
              label="clases"
              onChange={(period) => setClassPeriodSelection({ clientId: c.id, ...period })}
            />
            <Dumbbell size={18} className="text-stadio-gray" />
          </div>
        }
      />
      <CardBody className="space-y-2">
        {classBookingsInPeriod.length === 0 ? (
          <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
            No hay clases reservadas en {classPeriodLabel}.
          </p>
        ) : (
          classBookingsInPeriod.map((booking) => (
            <div
              key={booking.id}
              className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => openClass(booking)}
                  className="text-left text-sm font-bold text-stadio-black hover:text-stadio-red dark:text-white"
                >
                  {booking.className}
                </button>
                <p className="mt-0.5 text-xs text-stadio-gray">
                  {fmtShortDate(booking.date)} · {booking.time} · {trainerLink(booking.trainer)} · {booking.room}
                </p>
              </div>
              <Badge variant={bookingVariant(booking.status)} dot>{booking.status}</Badge>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );

  const reservationsSection = (
    <Card>
      <CardHeader
        title="RESERVAS"
        subtitle={`${reservationEntriesInPeriod.length} ${reservationEntriesInPeriod.length === 1 ? "reserva" : "reservas"}`}
        action={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <PeriodSelector
              period={reservationPeriod}
              years={reservationYears}
              label="reservas"
              onChange={(period) => {
                setReservationPeriodSelection({ clientId: c.id, ...period });
                setReservationVisible(8);
              }}
            />
            <Ticket size={18} className="text-stadio-gray" />
          </div>
        }
      />
      <CardBody className="space-y-2">
        {reservationEntriesInPeriod.length === 0 ? (
          <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
            No hay reservas en {reservationPeriodLabel}.
          </p>
        ) : (
          reservationEntriesInPeriod.slice(0, reservationVisible).map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-stadio-black dark:text-white">{entry.title}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stadio-gray">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={12} /> {fmtShortDate(entry.date)}
                  </span>
                  <span>· {entry.time}</span>
                  {entry.meta && <span>· {entry.meta}</span>}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                <Badge variant="neutral">{entry.kind}</Badge>
              </div>
            </div>
          ))
        )}
        {reservationEntriesInPeriod.length > reservationVisible && (
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => setReservationVisible((visible) => visible + 8)}
          >
            VER MÁS RESERVAS ({reservationEntriesInPeriod.length - reservationVisible})
          </Button>
        )}
      </CardBody>
    </Card>
  );

  return (
    <>
      <CommunityProfileView
        user={profile}
        workouts={workouts}
        avatarKind="client"
        avatarId={c.id}
        headerMeta={
          <>
            <p className="text-xs text-stadio-gray dark:text-white/50">
              {c.email} · {c.phone}
            </p>
            <MembershipBadges addons={membership.addons} className="mt-2" />
          </>
        }
        beforeAchievements={
          <div className="space-y-5">
            {membershipSection}
            {hasSportLevel && (
              <Card>
                <CardHeader
                  title="NIVEL DEPORTIVO"
                  subtitle="Nivel de los deportes"
                />
                <CardBody className="flex flex-wrap items-center gap-2">
                  {showPadelLevel && (
                    <PlayerLevelBadge clientId={c.id} sport="padel" showSport />
                  )}
                  {showTennisLevel && (
                    <PlayerLevelBadge clientId={c.id} sport="tennis" showSport />
                  )}
                </CardBody>
              </Card>
            )}
            {hasSportLevel && <ClientBehaviorCard clientId={c.id} />}
            <AccountAccessCard kind="client" refId={c.id} name={c.name} />
            {classesSection}
            {reservationsSection}
            {personalTrainerSection}
          </div>
        }
        historyTitle="ENTRENAMIENTOS FINALIZADOS"
        showExerciseLinks={false}
      />

      <ClassDetailModal gymClass={detailClass} onClose={() => setDetailClass(null)} />
    </>
  );
}
