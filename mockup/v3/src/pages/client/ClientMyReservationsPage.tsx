import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Baby,
  CalendarDays,
  CircleDot,
  Clock,
  CreditCard,
  Dumbbell,
  Info,
  RotateCcw,
  Timer,
  Trophy,
  Users,
  Waves,
} from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Card, CardBody } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { DatePicker } from "../../components/DatePicker";
import { Field, Select } from "../../components/Input";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useFacilityReservations } from "../../features/facilities/reservations";
import {
  filterHistoryEntries,
  getActivityLabel,
  getHistoryTemporalStatus,
  sortHistoryEntries,
  type HistoryEntry,
  type SortDirection,
  type SortField,
  type StatusFilter,
} from "../../features/facilities/history";
import { getParticipantLabel, useSportsReservations } from "../../features/sports/sportsReservations";
import {
  PERSONAL_SERVICES,
  usePersonalTrainingSessions,
} from "../../features/personalTraining/personalTrainingBooking";
import { formatDateLong } from "../../utils/date";
import type {
  FacilityReservation,
  FacilityType,
  PersonalTrainingSession,
  SportsReservation,
} from "../../types";

const FACILITY_ICONS: Record<FacilityType, typeof Trophy> = {
  padel: Trophy,
  tennis: CircleDot,
  pool: Waves,
  playground: Baby,
};

const STATUS_OPTIONS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "active", label: "Activas" },
  { id: "finished", label: "Finalizadas" },
];

const SORT_OPTIONS: { id: SortField; label: string }[] = [
  { id: "date", label: "Fecha" },
  { id: "activity", label: "Actividad" },
  { id: "duration", label: "Duración" },
];

type FacilityHistoryEntry = FacilityReservation & HistoryEntry & { kind: "facility" };
type SportsHistoryEntry = SportsReservation & HistoryEntry & { kind: "sports" };
type PersonalHistoryEntry = PersonalTrainingSession & HistoryEntry & { kind: "pt" };
type HistoryRow = FacilityHistoryEntry | SportsHistoryEntry | PersonalHistoryEntry;

export function ClientMyReservationsPage() {
  const client = useCurrentClient();
  const facilityReservations = useFacilityReservations();
  const sportsReservations = useSportsReservations();
  const personalSessions = usePersonalTrainingSessions();
  const [now, setNow] = useState(() => new Date());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sortField, setSortField] = useState<SortField>("date");
  const [direction, setDirection] = useState<SortDirection>("asc");
  const [rangeNotice, setRangeNotice] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const mine = useMemo<HistoryRow[]>(() => {
    const facilities: FacilityHistoryEntry[] = facilityReservations
      .filter(
        (reservation) =>
          reservation.ownerId === client.id && reservation.status !== "cancelled"
      )
      .map((reservation) => ({
        ...reservation,
        kind: "facility",
        activityLabel: getActivityLabel(reservation),
      }));

    const sports: SportsHistoryEntry[] = sportsReservations
      .filter((reservation) => reservation.ownerId === client.id)
      .map((reservation) => ({
        ...reservation,
        kind: "sports",
        activityLabel: reservation.title,
      }));

    const personal: PersonalHistoryEntry[] = personalSessions
      .filter((session) => session.clientId === client.id)
      .map((session) => ({
        ...session,
        kind: "pt",
        activityLabel:
          session.serviceType === "checkup" ? "Check-up" : "Entrenamiento personal",
      }));

    return [...facilities, ...sports, ...personal];
  }, [client.id, facilityReservations, sportsReservations, personalSessions]);

  const filtered = useMemo(
    () =>
      filterHistoryEntries(
        mine,
        { from: from || undefined, to: to || undefined, status },
        now
      ),
    [mine, from, to, status, now]
  );

  const sorted = useMemo(
    () => sortHistoryEntries(filtered, sortField, direction),
    [filtered, sortField, direction]
  );

  const handleFrom = (value: string) => {
    setFrom(value);
    if (value && to && value > to) {
      setTo(value);
      setRangeNotice("La fecha «Hasta» se ha ajustado para que el rango sea válido.");
    } else {
      setRangeNotice("");
    }
  };

  const handleTo = (value: string) => {
    setTo(value);
    if (value && from && value < from) {
      setFrom(value);
      setRangeNotice("La fecha «Desde» se ha ajustado para que el rango sea válido.");
    } else {
      setRangeNotice("");
    }
  };

  const clearFilters = () => {
    setFrom("");
    setTo("");
    setStatus("all");
    setSortField("date");
    setDirection("asc");
    setRangeNotice("");
  };

  const hasFilters = Boolean(from || to || status !== "all");

  return (
    <div className="space-y-5">
      <BackButton />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Mis reservas</h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Consulta tus reservas de instalaciones, clases deportivas y entrenamientos personales.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/client/reservations">
            <Button size="sm">
              <CalendarDays size={15} /> Nueva reserva
            </Button>
          </Link>
          <Link to="/client/sports">
            <Button variant="secondary" size="sm">
              <Trophy size={15} /> DEPORTES
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <DatePicker value={from} onChange={handleFrom} label="Desde" placeholder="Sin fecha inicial" />
            <DatePicker value={to} onChange={handleTo} label="Hasta" placeholder="Sin fecha final" />
            <Button
              variant="ghost"
              onClick={clearFilters}
              disabled={!hasFilters && sortField === "date" && direction === "asc"}
              className="justify-start lg:justify-center"
            >
              <RotateCcw size={15} /> Limpiar filtros
            </Button>
          </div>

          {rangeNotice && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300" role="status">
              <Info size={14} /> {rangeNotice}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-gray-100 pt-3 dark:border-white/10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-1.5 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Estado</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setStatus(option.id)}
                    aria-pressed={status === option.id}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      status === option.id
                        ? "bg-stadio-red text-white"
                        : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-stadio-gray-light/70 dark:bg-white/5 dark:text-white/60 dark:hover:bg-white/10"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="w-40">
                <Field label="Ordenar por">
                  <Select
                    value={sortField}
                    onChange={(event) => setSortField(event.target.value as SortField)}
                    aria-label="Ordenar reservas por"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>{option.label}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="w-40">
                <Field label="Dirección">
                  <Select
                    value={direction}
                    onChange={(event) => setDirection(event.target.value as SortDirection)}
                    aria-label="Dirección del orden"
                  >
                    <option value="asc">Ascendente</option>
                    <option value="desc">Descendente</option>
                  </Select>
                </Field>
              </div>
            </div>
          </div>

          <p className="text-xs text-stadio-gray dark:text-white/50">
            {sorted.length} {sorted.length === 1 ? "reserva" : "reservas"}
            {hasFilters ? " con los filtros actuales" : ""}
          </p>
        </CardBody>
      </Card>

      {mine.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Todavía no tienes reservas"
              message="Reserva una instalación o una clase deportiva desde sus apartados correspondientes."
            />
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link to="/client/reservations">
                <Button>RESERVAR INSTALACIÓN</Button>
              </Link>
              <Link to="/client/sports">
                <Button variant="secondary">VER DEPORTES</Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      ) : sorted.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="Sin resultados"
              message="No hay reservas que coincidan con los filtros seleccionados."
            />
            <div className="mt-4 flex justify-center">
              <Button variant="secondary" onClick={clearFilters}>
                <RotateCcw size={15} /> LIMPIAR FILTROS
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((row) => {
            const temporal = getHistoryTemporalStatus(row, now);
            const facilityRow = row.kind === "facility" ? row : null;
            const sportsRow = row.kind === "sports" ? row : null;
            const ptRow = row.kind === "pt" ? row : null;
            const isFacility = facilityRow !== null;
            const Icon = facilityRow
              ? FACILITY_ICONS[facilityRow.facilityType]
              : ptRow
                ? ptRow.serviceType === "checkup"
                  ? Activity
                  : Dumbbell
                : sportsRow?.serviceType === "personal_training"
                  ? Dumbbell
                  : sportsRow?.sport === "padel"
                    ? Trophy
                    : CircleDot;
            const ptStatus = ptRow ? ptRow.status ?? "confirmed" : null;
            const ptPrice = ptRow
              ? PERSONAL_SERVICES[
                  ptRow.serviceType === "checkup" ? "checkup" : "personal"
                ].price
              : null;

            return (
              <Card key={row.id}>
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
                      <Icon size={20} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-stadio-black dark:text-white">
                        {row.activityLabel}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stadio-gray-dark dark:text-white/60">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={13} className="text-stadio-red" /> {formatDateLong(row.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} className="text-stadio-red" /> {row.start}–{row.end}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Timer size={13} className="text-stadio-red" /> {row.durationMinutes} min
                        </span>
                        {facilityRow?.price !== undefined ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CreditCard size={13} className="text-stadio-red" />{" "}
                            {facilityRow.price.toLocaleString("es-ES")} €
                          </span>
                        ) : sportsRow?.price !== undefined ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CreditCard size={13} className="text-stadio-red" />{" "}
                            {sportsRow.price.toLocaleString("es-ES")} €
                          </span>
                        ) : ptRow ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CreditCard size={13} className="text-stadio-red" /> {ptPrice}€
                          </span>
                        ) : !isFacility ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CreditCard size={13} className="text-stadio-red" /> Precio pendiente
                          </span>
                        ) : null}
                        {sportsRow?.serviceType === "group_class" && (
                          <>
                            {sportsRow.category && <span>{sportsRow.category}</span>}
                            {sportsRow.level && <span>{sportsRow.level}</span>}
                            {sportsRow.court && <span>{sportsRow.court}</span>}
                          </>
                        )}
                        {sportsRow?.serviceType === "personal_training" && (
                          <>
                            {sportsRow.trainerName && (
                              <span className="inline-flex items-center gap-1.5">
                                <Dumbbell size={13} className="text-stadio-red" /> {sportsRow.trainerName}
                              </span>
                            )}
                            {sportsRow.participants && (
                              <span className="inline-flex items-center gap-1.5">
                                <Users size={13} className="text-stadio-red" />{" "}
                                {getParticipantLabel(sportsRow.participants)}
                              </span>
                            )}
                            {sportsRow.sessionCount !== undefined && sportsRow.sessionCount > 1 && (
                              <span>Bono de {sportsRow.sessionCount} sesiones</span>
                            )}
                          </>
                        )}
                        {ptRow && (
                          <>
                            <span className="inline-flex items-center gap-1.5">
                              <Dumbbell size={13} className="text-stadio-red" />{" "}
                              {ptRow.trainerName}
                            </span>
                            {ptStatus === "rejected" && ptRow.rejectionReason && (
                              <span className="w-full text-stadio-red">
                                Motivo: {ptRow.rejectionReason}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    <Badge variant={temporal === "active" ? "info" : "neutral"} dot>
                      {temporal === "active" ? "Activa" : "Finalizada"}
                    </Badge>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

