import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Eye, Search, Ticket, Users } from "lucide-react";
import { Card, CardBody } from "../Card";
import { StatCard } from "../StatCard";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Field, Input, Select } from "../Input";
import { Modal } from "../Modal";
import { Pagination } from "../Pagination";
import { useAdminBookings, type AdminBooking, type AdminBookingStatus } from "../../data/adminBookings";
import { fmtShortDate } from "../../data/classes";
import { clients } from "../../data/users";
import { addLocalDays, startOfLocalDay, toLocalDateKey } from "../../utils/date";
import type { GymClass } from "../../types";
import {
  getClassOccupancy,
  isClassBookingActive,
  isClassBookingOccupied,
} from "../../features/classes/classReservations";

const PAGE_SIZE = 8;

type Period = "today" | "week" | "month" | "custom";
type StatusFilter = "all" | AdminBookingStatus;

const PERIODS: { value: Period; label: string }[] = [
  { value: "today", label: "Hoy" },
  { value: "week", label: "Esta semana" },
  { value: "month", label: "Este mes" },
  { value: "custom", label: "Periodo personalizado" },
];

const STATUSES: AdminBookingStatus[] = ["Completada", "Finalizada", "Cancelada"];

const STATUS_VARIANT: Record<AdminBookingStatus, "success" | "warning" | "info" | "error"> = {
  Completada: "success",
  Finalizada: "info",
  Cancelada: "error",
};

function startOfWeekKey(now: Date): string {
  const offset = (now.getDay() + 6) % 7;
  return toLocalDateKey(addLocalDays(startOfLocalDay(now), -offset));
}

function endOfWeekKey(now: Date): string {
  const offset = (now.getDay() + 6) % 7;
  return toLocalDateKey(addLocalDays(startOfLocalDay(now), 6 - offset));
}

function periodRange(period: Period, customFrom: string, customTo: string, now: Date): { from: string; to: string } {
  const today = toLocalDateKey(now);
  if (period === "today") return { from: today, to: today };
  if (period === "week") return { from: startOfWeekKey(now), to: endOfWeekKey(now) };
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

function endTime(gymClass: GymClass): string {
  const [hours, minutes] = gymClass.time.split(":").map(Number);
  const duration = Number.parseInt(gymClass.duration, 10);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || !Number.isFinite(duration)) {
    return gymClass.time;
  }
  const total = hours * 60 + minutes + duration;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

interface ClassReservationsPanelProps {
  classes: GymClass[];
  selectedClassId: string | null;
  onSelectClass: (classId: string | null) => void;
}

export function ClassReservationsPanel({
  classes,
  selectedClassId,
  onSelectClass,
}: ClassReservationsPanelProps) {
  const navigate = useNavigate();
  const bookings = useAdminBookings();
  const now = new Date();
  const today = toLocalDateKey(now);

  const [period, setPeriod] = useState<Period>("month");
  const [customFrom, setCustomFrom] = useState(today);
  const [customTo, setCustomTo] = useState(today);
  const [classFilter, setClassFilter] = useState("all");
  const [monitorFilter, setMonitorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const clientById = useMemo(() => new Map(clients.map((client) => [client.id, client])), []);
  const range = periodRange(period, customFrom, customTo, now);

  const classNames = useMemo(
    () => [...new Set(classes.map((gymClass) => gymClass.name))].sort((a, b) => a.localeCompare(b, "es")),
    [classes]
  );
  const monitors = useMemo(
    () => [...new Set(classes.map((gymClass) => gymClass.trainer))].sort((a, b) => a.localeCompare(b, "es")),
    [classes]
  );

  const visibleClasses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return classes
      .filter((gymClass) => gymClass.date >= range.from && gymClass.date <= range.to)
      .filter((gymClass) => classFilter === "all" || gymClass.name === classFilter)
      .filter((gymClass) => monitorFilter === "all" || gymClass.trainer === monitorFilter)
      .filter((gymClass) => {
        const classBookings = bookings.filter((booking) => booking.classId === gymClass.id);
        if (statusFilter !== "all" && !classBookings.some((booking) => booking.status === statusFilter)) {
          return false;
        }
        if (q) {
          return classBookings.some((booking) =>
            (clientById.get(booking.clientId)?.name ?? booking.clientName)
              .toLowerCase()
              .includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [classes, range, classFilter, monitorFilter, statusFilter, query, bookings, clientById]);

  const activeBookings = visibleClasses.flatMap((gymClass) =>
    bookings.filter(
      (booking) =>
        booking.classId === gymClass.id &&
        isClassBookingActive(booking) &&
        (statusFilter === "all" || booking.status === statusFilter)
    )
  );
  const completedClasses = visibleClasses.filter((gymClass) => {
    const capacity = gymClass.capacity;
    return capacity > 0 && getClassOccupancy(bookings, gymClass.id) >= capacity;
  }).length;
  const availableClasses = visibleClasses.filter(
    (gymClass) => getClassOccupancy(bookings, gymClass.id) < gymClass.capacity
  ).length;

  const totalPages = Math.max(1, Math.ceil(visibleClasses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedClasses = visibleClasses.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selectedClass = selectedClassId
    ? classes.find((gymClass) => gymClass.id === selectedClassId) ?? null
    : null;
  const selectedBookings = selectedClass
    ? bookings.filter((booking) => booking.classId === selectedClass.id)
    : [];
  const selectedActiveBookings = selectedBookings.filter(isClassBookingOccupied);
  const selectedCancelledBookings = selectedBookings.filter((booking) => booking.status === "Cancelada");
  const selectedCompleted = selectedBookings.filter((booking) => booking.status === "Completada").length;

  const resetFilters = () => {
    setPeriod("month");
    setCustomFrom(today);
    setCustomTo(today);
    setClassFilter("all");
    setMonitorFilter("all");
    setStatusFilter("all");
    setQuery("");
    setPage(1);
    onSelectClass(null);
  };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Reservas activas"
          value={String(activeBookings.length)}
          icon={<Ticket size={20} />}
          description="Completadas en el periodo filtrado"
        />
        <StatCard
          label="Clases completas"
          value={String(completedClasses)}
          icon={<Users size={20} />}
          description="Capacidad cubierta por reservas no canceladas"
        />
        <StatCard
          label="Clases con plazas"
          value={String(availableClasses)}
          icon={<CalendarDays size={20} />}
          description="Clases con capacidad disponible"
        />
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <div className="relative self-end xl:col-span-2">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input
                value={query}
                onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                placeholder="Buscar por cliente..."
                aria-label="Buscar reservas por cliente"
                className="pl-9"
              />
            </div>
            <Field label="Periodo">
              <Select
                aria-label="Filtrar reservas de clases por periodo"
                value={period}
                onChange={(event) => { setPeriod(event.target.value as Period); setPage(1); }}
              >
                {PERIODS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Clase">
              <Select
                aria-label="Filtrar por clase"
                value={classFilter}
                onChange={(event) => { setClassFilter(event.target.value); setPage(1); }}
              >
                <option value="all">Todas las clases</option>
                {classNames.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Monitor">
              <Select
                aria-label="Filtrar por monitor"
                value={monitorFilter}
                onChange={(event) => { setMonitorFilter(event.target.value); setPage(1); }}
              >
                <option value="all">Todos los monitores</option>
                {monitors.map((monitor) => (
                  <option key={monitor} value={monitor}>{monitor}</option>
                ))}
              </Select>
            </Field>
            <Field label="Estado de reserva">
              <Select
                aria-label="Filtrar por estado de reserva"
                value={statusFilter}
                onChange={(event) => { setStatusFilter(event.target.value as StatusFilter); setPage(1); }}
              >
                <option value="all">Todos los estados</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </Select>
            </Field>
          </div>
          {period === "custom" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
              <Field label="Desde">
                <Input
                  type="date"
                  value={customFrom}
                  onChange={(event) => { setCustomFrom(event.target.value); setPage(1); }}
                />
              </Field>
              <Field label="Hasta">
                <Input
                  type="date"
                  value={customTo}
                  onChange={(event) => { setCustomTo(event.target.value); setPage(1); }}
                />
              </Field>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs text-stadio-gray dark:text-white/40">
              {visibleClasses.length} {visibleClasses.length === 1 ? "clase" : "clases"} en el periodo
            </p>
            <Button variant="ghost" size="sm" onClick={resetFilters}>Limpiar filtros</Button>
          </div>
        </CardBody>
      </Card>

      {visibleClasses.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="No hay clases con reservas"
              message="Prueba otro periodo o limpia los filtros para consultar las inscripciones."
            />
          </CardBody>
        </Card>
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            {pagedClasses.map((gymClass) => {
              const occupied = getClassOccupancy(bookings, gymClass.id);
              const full = gymClass.capacity > 0 && occupied >= gymClass.capacity;
              return (
                <Card key={gymClass.id}>
                  <CardBody className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                          {gymClass.name}
                        </p>
                        <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                          {fmtShortDate(gymClass.date)} · {gymClass.time}–{endTime(gymClass)}
                        </p>
                      </div>
                      <Badge variant={full ? "error" : "success"} dot>
                        {full ? "Completa" : "Con plazas"}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stadio-gray-dark dark:text-white/60">
                      <span>{gymClass.trainer}</span>
                      <span>{gymClass.room}</span>
                      <span className={full ? "font-bold text-stadio-red" : "font-bold text-stadio-black dark:text-white"}>
                        {occupied}/{gymClass.capacity} plazas
                      </span>
                      {occupied === 0 && <span className="italic text-stadio-gray">Sin inscripciones</span>}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      onClick={() => onSelectClass(gymClass.id)}
                    >
                      <Eye size={14} /> VER PARTICIPANTES
                    </Button>
                  </CardBody>
                </Card>
              );
            })}
          </div>
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <Modal
        open={selectedClass !== null}
        onClose={() => onSelectClass(null)}
        title={selectedClass ? `Reservas · ${selectedClass.name}` : "Reservas de clase"}
        size="lg"
      >
        {selectedClass && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-stadio-red to-red-800 p-5 text-white">
              <p className="text-xs font-semibold text-white/70">
                {fmtShortDate(selectedClass.date)} · {selectedClass.time}–{endTime(selectedClass)} · {selectedClass.room}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold">{selectedClass.name}</h3>
              <p className="mt-1 text-sm text-white/75">
                {selectedClass.trainer} · Capacidad {selectedClass.capacity}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-stadio-gray">Completadas</p>
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">{selectedCompleted}</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-stadio-gray">Ocupadas</p>
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">{selectedActiveBookings.length}</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-stadio-gray">Capacidad</p>
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">{selectedClass.capacity}</p>
              </div>
              <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-stadio-gray">Disponibles</p>
                <p className="mt-1 text-lg font-extrabold text-stadio-black dark:text-white">
                  {Math.max(0, selectedClass.capacity - selectedActiveBookings.length)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">
                Participantes ({selectedActiveBookings.length})
              </p>
              {selectedActiveBookings.length === 0 ? (
                <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
                  Esta sesión todavía no tiene inscripciones.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {selectedActiveBookings.map((booking) => (
                    <ParticipantRow
                      key={booking.id}
                      booking={booking}
                      name={clientById.get(booking.clientId)?.name ?? booking.clientName}
                      email={clientById.get(booking.clientId)?.email}
                      onOpenClient={
                        clientById.has(booking.clientId)
                          ? () => navigate(`/admin/clients/${booking.clientId}`)
                          : undefined
                      }
                    />
                  ))}
                </div>
              )}
            </div>

            {selectedCancelledBookings.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">
                  Canceladas ({selectedCancelledBookings.length})
                </p>
                <div className="space-y-1.5 opacity-75">
                  {selectedCancelledBookings.map((booking) => (
                    <ParticipantRow
                      key={booking.id}
                      booking={booking}
                      name={clientById.get(booking.clientId)?.name ?? booking.clientName}
                      email={clientById.get(booking.clientId)?.email}
                      onOpenClient={
                        clientById.has(booking.clientId)
                          ? () => navigate(`/admin/clients/${booking.clientId}`)
                          : undefined
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-stadio-gray dark:text-white/40">
              La asistencia de clases dirigidas no está registrada en este módulo. Las reservas canceladas no
              se contabilizan como plazas ocupadas.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}

function ParticipantRow({
  booking,
  name,
  email,
  onOpenClient,
}: {
  booking: AdminBooking;
  name: string;
  email?: string;
  onOpenClient?: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        onClick={onOpenClient}
        disabled={!onOpenClient}
        className="min-w-0 text-left disabled:cursor-default"
      >
        <p className="truncate text-sm font-bold text-stadio-black hover:text-stadio-red disabled:hover:text-stadio-black dark:text-white">
          {name}
        </p>
        {email && <p className="truncate text-xs text-stadio-gray dark:text-white/50">{email}</p>}
      </button>
      <Badge variant={STATUS_VARIANT[booking.status]} dot>{booking.status}</Badge>
    </div>
  );
}
