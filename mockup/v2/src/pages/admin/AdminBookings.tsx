import { useMemo, useState } from "react";
import {
  Ban,
  Building2,
  Eye,
  Plus,
  RotateCcw,
  Search,
  Ticket,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { StatCard } from "../../components/StatCard";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { DataTable } from "../../components/DataTable";
import { Field, Input, Select } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { Pagination } from "../../components/Pagination";
import { Confirmation } from "../../components/Confirmation";
import { clients } from "../../data/users";
import {
  FACILITY_ORDER,
  getFacilityDefinition,
  getFacilityResource,
} from "../../features/facilities/facilityConfig";
import {
  cancelFacilityReservation,
  createFacilityReservation,
  useFacilityReservations,
} from "../../features/facilities/reservations";
import {
  generateFacilitySlots,
  getSlotAvailability,
  minutesToTime,
  parseTimeToMinutes,
  timeRangesOverlap,
  combineLocalDateTime,
  getBookingWindow,
  addLocalDays,
  startOfLocalDay,
  toLocalDateKey,
} from "../../features/facilities/availability";
import { formatDateLong, formatDateShort } from "../../utils/date";
import {
  getFacilityReservationStatus,
  type FacilityReservationStatus,
} from "../../features/facilities/adminReservations";
import { useToast } from "../../hooks/useToast";
import type { FacilityReservation, FacilityType } from "../../types";

type ReservationStatus = FacilityReservationStatus;
type Period = "today" | "week" | "month" | "custom";
type FacilityFilter = "all" | FacilityType;
type StatusFilter = "all" | ReservationStatus;

const PAGE_SIZE = 8;
const PERIODS: { value: Period; label: string }[] = [
  { value: "today", label: "Hoy" },
  { value: "week", label: "Esta semana" },
  { value: "month", label: "Este mes" },
  { value: "custom", label: "Periodo personalizado" },
];

const STATUS_META: Record<
  ReservationStatus,
  { label: string; variant: "success" | "info" | "error" }
> = {
  confirmed: { label: "Confirmada", variant: "success" },
  finished: { label: "Finalizada", variant: "info" },
  cancelled: { label: "Cancelada", variant: "error" },
};

function startOfWeekKey(now: Date): string {
  const offset = (now.getDay() + 6) % 7;
  return toLocalDateKey(addLocalDays(startOfLocalDay(now), -offset));
}

function endOfWeekKey(now: Date): string {
  const offset = (now.getDay() + 6) % 7;
  return toLocalDateKey(addLocalDays(startOfLocalDay(now), 6 - offset));
}

function monthRange(now: Date): { from: string; to: string } {
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return { from: toLocalDateKey(from), to: toLocalDateKey(to) };
}

function periodRange(
  period: Period,
  customFrom: string,
  customTo: string,
  now: Date
): { from: string; to: string } {
  const today = toLocalDateKey(now);
  if (period === "today") return { from: today, to: today };
  if (period === "week") return { from: startOfWeekKey(now), to: endOfWeekKey(now) };
  if (period === "month") return monthRange(now);
  const from = customFrom || today;
  const to = customTo || from;
  return from <= to ? { from, to } : { from: to, to: from };
}

function facilityLabel(type: FacilityType): string {
  return getFacilityDefinition(type).name;
}

function statusBadge(reservation: FacilityReservation, now: Date) {
  const status = getFacilityReservationStatus(reservation, now);
  const meta = STATUS_META[status];
  return <Badge variant={meta.variant} dot>{meta.label}</Badge>;
}

function isWithinFacilityHours(type: FacilityType, time: string): boolean {
  const definition = getFacilityDefinition(type);
  const minutes = parseTimeToMinutes(time);
  return minutes >= parseTimeToMinutes(definition.openTime) && minutes < parseTimeToMinutes(definition.closeTime);
}

function firstAvailableStart(
  facilities: FacilityReservation[],
  type: FacilityType,
  resourceId: string,
  date: string,
  duration: number
): string {
  const definition = getFacilityDefinition(type);
  const resource = definition.resources.find((item) => item.id === resourceId);
  const slots = generateFacilitySlots(definition, duration);
  if (!resource) return slots[0]?.start ?? "";
  const now = new Date();
  return (
    slots.find(
      (slot) => getSlotAvailability(definition, resource, date, slot, facilities, now).status === "available"
    )?.start ?? slots[0]?.start ?? ""
  );
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminBookings() {
  const { notify } = useToast();
  const reservations = useFacilityReservations();
  const now = new Date();
  const today = toLocalDateKey(now);

  const [query, setQuery] = useState("");
  const [facilityFilter, setFacilityFilter] = useState<FacilityFilter>("all");
  const [resourceFilter, setResourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [period, setPeriod] = useState<Period>("today");
  const [customFrom, setCustomFrom] = useState(today);
  const [customTo, setCustomTo] = useState(today);
  const [page, setPage] = useState(1);

  const [availabilityDate, setAvailabilityDate] = useState(today);
  const [availabilityType, setAvailabilityType] = useState<FacilityType>("padel");
  const [availabilityTime, setAvailabilityTime] = useState("09:30");

  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [newClientId, setNewClientId] = useState(clients[0]?.id ?? "");
  const [newType, setNewType] = useState<FacilityType>("padel");
  const [newResourceId, setNewResourceId] = useState(getFacilityDefinition("padel").resources[0].id);
  const [newDate, setNewDate] = useState(today);
  const [newDuration, setNewDuration] = useState(getFacilityDefinition("padel").slotMinutes);
  const [newStart, setNewStart] = useState("");

  const [detail, setDetail] = useState<FacilityReservation | null>(null);
  const [cancelTarget, setCancelTarget] = useState<FacilityReservation | null>(null);

  const clientById = useMemo(() => new Map(clients.map((client) => [client.id, client])), []);
  const range = periodRange(period, customFrom, customTo, now);
  const filteredResources = FACILITY_ORDER.flatMap((type) =>
    getFacilityDefinition(type).resources.map((resource) => ({ type, resource }))
  ).filter(({ type, resource }) => {
    if (facilityFilter !== "all" && type !== facilityFilter) return false;
    if (resourceFilter !== "all" && resource.id !== resourceFilter) return false;
    return true;
  });

  const filtered = (() => {
    const q = query.trim().toLowerCase();
    return reservations
      .filter((reservation) => {
        if (reservation.date < range.from || reservation.date > range.to) return false;
        if (facilityFilter !== "all" && reservation.facilityType !== facilityFilter) return false;
        if (resourceFilter !== "all" && reservation.resourceId !== resourceFilter) return false;
        const status = getFacilityReservationStatus(reservation, now);
        if (statusFilter !== "all" && status !== statusFilter) return false;
        if (q) {
          const client = clientById.get(reservation.ownerId);
          if (!client || !client.name.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
  })();

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const availabilityDefinition = getFacilityDefinition(availabilityType);
  const availabilitySlots = generateFacilitySlots(availabilityDefinition);
  const availabilitySlot =
    availabilitySlots.find((slot) => slot.start === availabilityTime) ?? availabilitySlots[0];

  const activeAvailabilityReservations = reservations.filter(
    (reservation) =>
      reservation.status !== "cancelled" &&
      reservation.facilityType === availabilityType &&
      reservation.date === availabilityDate
  );

  const occupancyWindow = availabilitySlot
    ? { start: availabilitySlot.start, end: availabilitySlot.end }
    : { start: availabilityTime, end: minutesToTime(parseTimeToMinutes(availabilityTime) + 60) };

  const dayReservations = filtered.filter((reservation) => reservation.date === availabilityDate);
  const dayConfirmed = dayReservations.filter(
    (reservation) => getFacilityReservationStatus(reservation, now) === "confirmed"
  ).length;
  const dayCancelled = dayReservations.filter(
    (reservation) => getFacilityReservationStatus(reservation, now) === "cancelled"
  ).length;

  const occupiedResources = filteredResources.filter(({ type }) => isWithinFacilityHours(type, occupancyWindow.start)).filter(({ type, resource }) =>
    reservations.some(
      (reservation) =>
        reservation.status !== "cancelled" &&
        reservation.facilityType === type &&
        reservation.resourceId === resource.id &&
        reservation.date === availabilityDate &&
        timeRangesOverlap(reservation.start, reservation.end, occupancyWindow.start, occupancyWindow.end)
    )
  ).length;

  const availablePlazas = filteredResources.reduce((total, { type, resource }) => {
    if (!isWithinFacilityHours(type, occupancyWindow.start)) return total;
    const definition = getFacilityDefinition(type);
    const booked = reservations.filter(
      (reservation) =>
        reservation.status !== "cancelled" &&
        reservation.facilityType === type &&
        reservation.resourceId === resource.id &&
        reservation.date === availabilityDate &&
        timeRangesOverlap(reservation.start, reservation.end, occupancyWindow.start, occupancyWindow.end)
    ).length;
    return total + Math.max(0, definition.capacityPerSlot - booked);
  }, 0);

  const cancellations = filtered.filter(
    (reservation) => getFacilityReservationStatus(reservation, now) === "cancelled"
  ).length;

  const typeSummaries = FACILITY_ORDER.map((type) => {
    const definition = getFacilityDefinition(type);
    const typeResources = definition.resources.filter(
      (resource) => resourceFilter === "all" || resource.id === resourceFilter
    );
    const inHours =
      parseTimeToMinutes(availabilityTime) >= parseTimeToMinutes(definition.openTime) &&
      parseTimeToMinutes(availabilityTime) < parseTimeToMinutes(definition.closeTime);
    let booked = 0;
    let occupied = 0;
    for (const resource of typeResources) {
      const count = reservations.filter(
        (reservation) =>
          reservation.status !== "cancelled" &&
          reservation.facilityType === type &&
          reservation.resourceId === resource.id &&
          reservation.date === availabilityDate &&
          timeRangesOverlap(reservation.start, reservation.end, occupancyWindow.start, occupancyWindow.end)
      ).length;
      if (count > 0) occupied += 1;
      booked += Math.min(definition.capacityPerSlot, count);
    }
    const capacity = typeResources.length * definition.capacityPerSlot;
    return {
      type,
      definition,
      resources: typeResources.length,
      occupied,
      available: Math.max(0, typeResources.length - occupied),
      booked,
      capacity,
      pct: capacity > 0 ? Math.round((booked / capacity) * 100) : null,
      inHours,
    };
  });

  const changePeriod = (next: Period) => {
    setPeriod(next);
    setPage(1);
    const nextRange = periodRange(next, customFrom, customTo, now);
    setAvailabilityDate(next === "today" ? today : nextRange.from);
  };

  const changeCustomFrom = (value: string) => {
    setCustomFrom(value);
    setPeriod("custom");
    setPage(1);
    if (value) setAvailabilityDate(value);
  };

  const changeCustomTo = (value: string) => {
    setCustomTo(value);
    setPeriod("custom");
    setPage(1);
  };

  const clearFilters = () => {
    setQuery("");
    setFacilityFilter("all");
    setResourceFilter("all");
    setStatusFilter("all");
    setPeriod("today");
    setCustomFrom(today);
    setCustomTo(today);
    setPage(1);
    setAvailabilityDate(today);
    setAvailabilityType("padel");
    setAvailabilityTime("09:30");
  };

  const openCreate = (prefill?: {
    type: FacilityType;
    resourceId: string;
    date: string;
    start?: string;
  }) => {
    const type = prefill?.type ?? availabilityType;
    const definition = getFacilityDefinition(type);
    const duration = definition.durationOptions?.[0]?.minutes ?? definition.slotMinutes;
    const slots = generateFacilitySlots(definition, duration);
    const resourceId = prefill?.resourceId ?? definition.resources[0]?.id ?? "";
    const date = prefill?.date ?? availabilityDate;
    const start =
      prefill?.start ??
      firstAvailableStart(reservations, type, resourceId, date, duration) ??
      slots.find((slot) => slot.start === availabilityTime)?.start ??
      slots[0]?.start ??
      "";
    setNewClientId(clients[0]?.id ?? "");
    setNewType(type);
    setNewResourceId(resourceId);
    setNewDate(date);
    setNewDuration(duration);
    setNewStart(start);
    setCreateError("");
    setCreateOpen(true);
  };

  const changeNewType = (type: FacilityType) => {
    const definition = getFacilityDefinition(type);
    const duration = definition.durationOptions?.[0]?.minutes ?? definition.slotMinutes;
    const resourceId = definition.resources[0]?.id ?? "";
    setNewType(type);
    setNewResourceId(resourceId);
    setNewDuration(duration);
    setNewStart(firstAvailableStart(reservations, type, resourceId, newDate, duration));
    setCreateError("");
  };

  const changeNewDuration = (duration: number) => {
    setNewDuration(duration);
    setNewStart(firstAvailableStart(reservations, newType, newResourceId, newDate, duration));
    setCreateError("");
  };

  const changeNewResource = (resourceId: string) => {
    setNewResourceId(resourceId);
    setNewStart(firstAvailableStart(reservations, newType, resourceId, newDate, newDuration));
    setCreateError("");
  };

  const changeNewDate = (date: string) => {
    setNewDate(date);
    setNewStart(firstAvailableStart(reservations, newType, newResourceId, date, newDuration));
    setCreateError("");
  };

  const newDefinition = getFacilityDefinition(newType);
  const newSlots = generateFacilitySlots(newDefinition, newDuration);
  const newSlot = newSlots.find((slot) => slot.start === newStart) ?? newSlots[0];

  const createReservation = () => {
    if (!newClientId) {
      setCreateError("Selecciona un cliente.");
      return;
    }
    if (!newSlot) {
      setCreateError("No hay una franja válida disponible para esta instalación.");
      return;
    }
    const client = clientById.get(newClientId);
    const result = createFacilityReservation(
      {
        facilityType: newType,
        resourceId: newResourceId,
        date: newDate,
        start: newSlot.start,
        end: newSlot.end,
      },
      newClientId,
      new Date()
    );
    if (!result.ok) {
      setCreateError(result.message);
      notify(result.message, "warning");
      return;
    }
    setCreateOpen(false);
    setAvailabilityType(newType);
    setAvailabilityDate(newDate);
    setAvailabilityTime(newSlot.start);
    setPage(1);
    notify(`Reserva creada para ${client?.name ?? "el cliente"}.`, "success");
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    cancelFacilityReservation(cancelTarget.id);
    notify("Reserva cancelada. Se mantiene en el histórico.", "info");
    setCancelTarget(null);
    setDetail(null);
  };

  const openTypeAvailability = (type: FacilityType) => {
    setAvailabilityType(type);
    const first = generateFacilitySlots(getFacilityDefinition(type))[0];
    if (first) setAvailabilityTime(first.start);
    document.getElementById("facility-agenda")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            Reservas de instalaciones
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Gestiona las reservas de espacios deportivos y consulta su disponibilidad.
          </p>
        </div>
        <Button onClick={() => openCreate()}>
          <Plus size={18} /> NUEVA RESERVA
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Reservas de hoy"
          value={String(dayReservations.length)}
          icon={<Ticket size={20} />}
          description={`${dayConfirmed} activas · ${dayCancelled} canceladas · ${formatDateShort(availabilityDate)}`}
        />
        <StatCard
          label="Instalaciones ocupadas"
          value={String(occupiedResources)}
          icon={<Building2 size={20} />}
          description={`Franja ${occupancyWindow.start}–${occupancyWindow.end}`}
        />
        <StatCard
          label="Plazas disponibles"
          value={String(availablePlazas)}
          icon={<Users size={20} />}
          description="Capacidad libre en la franja seleccionada"
        />
        <StatCard
          label="Cancelaciones"
          value={String(cancellations)}
          icon={<Ban size={20} />}
          description="Reservas canceladas en el periodo filtrado"
        />
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <div className="relative self-end xl:col-span-2">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por cliente..."
                aria-label="Buscar reservas por cliente"
                className="pl-9"
              />
            </div>
            <Field label="Tipo de instalación">
              <Select
                aria-label="Filtrar por tipo de instalación"
                value={facilityFilter}
                onChange={(event) => {
                  const value = event.target.value as FacilityFilter;
                  setFacilityFilter(value);
                  setResourceFilter("all");
                  setPage(1);
                  if (value !== "all") {
                    setAvailabilityType(value);
                    const first = generateFacilitySlots(getFacilityDefinition(value))[0];
                    if (first) setAvailabilityTime(first.start);
                  }
                }}
              >
                <option value="all">Todas las instalaciones</option>
                {FACILITY_ORDER.map((type) => (
                  <option key={type} value={type}>{facilityLabel(type)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Recurso">
              <Select
                aria-label="Filtrar por recurso"
                value={resourceFilter}
                onChange={(event) => {
                  const value = event.target.value;
                  setResourceFilter(value);
                  setPage(1);
                  if (value !== "all") {
                    const type = FACILITY_ORDER.find((candidate) =>
                      getFacilityDefinition(candidate).resources.some((resource) => resource.id === value)
                    );
                    if (type) {
                      setAvailabilityType(type);
                      const first = generateFacilitySlots(getFacilityDefinition(type))[0];
                      if (first) setAvailabilityTime(first.start);
                    }
                  }
                }}
              >
                <option value="all">Todos los recursos</option>
                {FACILITY_ORDER.flatMap((type) =>
                  facilityFilter !== "all" && type !== facilityFilter
                    ? []
                    : getFacilityDefinition(type).resources.map((resource) => (
                        <option key={resource.id} value={resource.id}>
                          {facilityLabel(type)} · {resource.name}
                        </option>
                      ))
                )}
              </Select>
            </Field>
            <Field label="Estado">
              <Select
                aria-label="Filtrar por estado de reserva"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value as StatusFilter);
                  setPage(1);
                }}
              >
                <option value="all">Todos los estados</option>
                <option value="confirmed">Confirmada</option>
                <option value="finished">Finalizada</option>
                <option value="cancelled">Cancelada</option>
              </Select>
            </Field>
            <Field label="Periodo">
              <Select
                aria-label="Filtrar por periodo"
                value={period}
                onChange={(event) => changePeriod(event.target.value as Period)}
              >
                {PERIODS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </Select>
            </Field>
          </div>
          {period === "custom" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
              <Field label="Desde">
                <Input type="date" value={customFrom} onChange={(event) => changeCustomFrom(event.target.value)} />
              </Field>
              <Field label="Hasta">
                <Input type="date" value={customTo} onChange={(event) => changeCustomTo(event.target.value)} />
              </Field>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs text-stadio-gray dark:text-white/40">
              {filtered.length} {filtered.length === 1 ? "reserva" : "reservas"} en el periodo
            </p>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <RotateCcw size={14} /> LIMPIAR FILTROS
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Disponibilidad de instalaciones"
          subtitle={`${formatDateLong(availabilityDate)} · ${occupancyWindow.start}–${occupancyWindow.end}`}
          action={
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Input
                type="date"
                value={availabilityDate}
                onChange={(event) => setAvailabilityDate(event.target.value)}
                aria-label="Fecha de disponibilidad"
                className="w-36"
              />
              <Select
                value={availabilityType}
                onChange={(event) => {
                  const type = event.target.value as FacilityType;
                  setAvailabilityType(type);
                  const first = generateFacilitySlots(getFacilityDefinition(type))[0];
                  if (first) setAvailabilityTime(first.start);
                }}
                aria-label="Tipo de instalación para disponibilidad"
              >
                {FACILITY_ORDER.map((type) => (
                  <option key={type} value={type}>{facilityLabel(type)}</option>
                ))}
              </Select>
              <Select
                value={availabilitySlot?.start ?? availabilityTime}
                onChange={(event) => setAvailabilityTime(event.target.value)}
                aria-label="Franja horaria de disponibilidad"
              >
                {availabilitySlots.map((slot) => (
                  <option key={slot.start} value={slot.start}>{slot.start}–{slot.end}</option>
                ))}
              </Select>
            </div>
          }
        />
        <CardBody className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {typeSummaries.map((summary) => (
              <button
                key={summary.type}
                type="button"
                onClick={() => openTypeAvailability(summary.type)}
                className="rounded-2xl border border-gray-100 bg-white p-4 text-left transition-colors hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-stadio-black dark:text-white">{summary.definition.name}</p>
                    <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                      {summary.resources} {summary.resources === 1 ? "recurso" : "recursos"}
                    </p>
                  </div>
                  <Badge variant={summary.inHours ? "neutral" : "warning"}>
                    {summary.inHours ? `${summary.pct ?? 0}%` : "Fuera de horario"}
                  </Badge>
                </div>
                <p className="mt-3 text-xs text-stadio-gray-dark dark:text-white/60">
                  {summary.inHours
                    ? `${summary.occupied} ocupados · ${summary.available} disponibles`
                    : "Sin datos en la franja seleccionada"}
                </p>
              </button>
            ))}
          </div>

          <div id="facility-agenda" className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 dark:border-white/10">
                  <th className="sticky left-0 z-10 min-w-36 bg-white px-3 py-2 font-bold uppercase tracking-wide text-stadio-gray dark:bg-stadio-black dark:text-white/40">
                    {availabilityDefinition.name}
                  </th>
                  {availabilitySlots.map((slot) => (
                    <th
                      key={slot.start}
                      className={`px-2 py-2 text-center font-bold ${
                        slot.start === availabilitySlot?.start
                          ? "text-stadio-red"
                          : "text-stadio-gray dark:text-white/40"
                      }`}
                    >
                      {slot.start}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {availabilityDefinition.resources
                  .filter((resource) => resourceFilter === "all" || resource.id === resourceFilter)
                  .map((resource) => (
                    <tr key={resource.id} className="border-b border-gray-50 dark:border-white/5">
                      <th className="sticky left-0 z-10 bg-white px-3 py-2 text-sm font-bold text-stadio-black dark:bg-stadio-black dark:text-white">
                        {resource.name}
                      </th>
                      {availabilitySlots.map((slot) => {
                        const bookings = activeAvailabilityReservations.filter(
                          (reservation) =>
                            reservation.resourceId === resource.id &&
                            timeRangesOverlap(reservation.start, reservation.end, slot.start, slot.end)
                        );
                        const start = combineLocalDateTime(availabilityDate, slot.start);
                        const window = getBookingWindow(now);
                        const unavailable =
                          start.getTime() < window.from.getTime() || start.getTime() > window.to.getTime();
                        const full = bookings.length >= availabilityDefinition.capacityPerSlot;
                        const hasBookings = bookings.length > 0;
                        const selected = slot.start === availabilitySlot?.start;
                        return (
                          <td key={slot.start} className="px-1.5 py-1.5 text-center">
                            <button
                              type="button"
                              disabled={unavailable}
                              onClick={() => {
                                if (hasBookings) {
                                  setDetail(bookings[0]);
                                } else {
                                  openCreate({
                                    type: availabilityType,
                                    resourceId: resource.id,
                                    date: availabilityDate,
                                    start: slot.start,
                                  });
                                }
                              }}
                              title={
                                unavailable
                                  ? "Fuera de la ventana de reserva"
                                  : hasBookings
                                    ? `${bookings.length} reserva(s) · ${bookings[0].start}–${bookings[0].end}`
                                    : "Reservar esta franja"
                              }
                              className={`w-full rounded-lg border px-1.5 py-2 text-[10px] font-bold transition-colors ${
                                unavailable
                                  ? "cursor-not-allowed border-gray-100 bg-stadio-gray-light/40 text-stadio-gray/50 dark:border-white/5 dark:bg-white/[0.02] dark:text-white/25"
                                  : full
                                    ? "border-stadio-red/30 bg-stadio-red/10 text-stadio-red hover:border-stadio-red/60"
                                    : hasBookings
                                      ? "border-amber-200 bg-amber-50 text-amber-700 hover:border-amber-400 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                                      : "border-green-200 bg-green-50 text-stadio-green hover:border-green-400 dark:border-green-900/40 dark:bg-green-950/20"
                              } ${selected ? "ring-2 ring-stadio-red/30" : ""}`}
                            >
                              {unavailable
                                ? "—"
                                : full
                                  ? "Completo"
                                  : hasBookings
                                    ? `${bookings.length}/${availabilityDefinition.capacityPerSlot}`
                                    : "Libre"}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Reservas" subtitle="Reservas de instalaciones y recursos reservables" />
        <DataTable<FacilityReservation>
          columns={[
            {
              key: "client",
              header: "Cliente",
              render: (reservation) => (
                <span className="font-semibold text-stadio-black dark:text-white">
                  {clientById.get(reservation.ownerId)?.name ?? "Cliente no encontrado"}
                </span>
              ),
            },
            {
              key: "facility",
              header: "Instalación",
              render: (reservation) => (
                <span>
                  {facilityLabel(reservation.facilityType)} · {reservation.resourceName}
                </span>
              ),
            },
            {
              key: "date",
              header: "Fecha",
              render: (reservation) => formatDateShort(reservation.date),
            },
            {
              key: "time",
              header: "Horario",
              render: (reservation) => `${reservation.start}–${reservation.end}`,
            },
            {
              key: "occupancy",
              header: "Ocupación",
              render: () => <span className="text-xs text-stadio-gray">—</span>,
            },
            {
              key: "status",
              header: "Estado",
              render: (reservation) => statusBadge(reservation, now),
            },
            {
              key: "actions",
              header: "Acciones",
              className: "sticky right-0 bg-white dark:bg-stadio-black",
              render: (reservation) => (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDetail(reservation)}
                    className="rounded-lg p-2 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                    aria-label="Ver reserva"
                    title="Ver reserva"
                  >
                    <Eye size={16} />
                  </button>
                  {getFacilityReservationStatus(reservation, now) === "confirmed" && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(reservation)}
                      className="rounded-lg p-2 text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/40"
                      aria-label="Cancelar reserva"
                      title="Cancelar reserva"
                    >
                      <Ban size={16} />
                    </button>
                  )}
                </div>
              ),
            },
          ]}
          rows={paged}
          emptyText="No hay reservas de instalaciones con los filtros seleccionados."
        />
        <div className="px-4 pb-4">
          <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
        </div>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva reserva de instalación">
        <div className="space-y-3">
          <Field label="Cliente">
            <Select value={newClientId} onChange={(event) => setNewClientId(event.target.value)}>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo de instalación">
              <Select value={newType} onChange={(event) => changeNewType(event.target.value as FacilityType)}>
                {FACILITY_ORDER.map((type) => (
                  <option key={type} value={type}>{facilityLabel(type)}</option>
                ))}
              </Select>
            </Field>
            <Field label="Recurso">
              <Select value={newResourceId} onChange={(event) => changeNewResource(event.target.value)}>
                {newDefinition.resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>{resource.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fecha">
              <Input type="date" value={newDate} onChange={(event) => changeNewDate(event.target.value)} />
            </Field>
            <Field label="Duración">
              <Select value={newDuration} onChange={(event) => changeNewDuration(Number(event.target.value))}>
                {(newDefinition.durationOptions ?? [{ minutes: newDefinition.slotMinutes, price: newDefinition.price ?? 0 }]).map((option) => (
                  <option key={option.minutes} value={option.minutes}>{option.minutes} min</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Franja disponible">
            <Select value={newSlot?.start ?? ""} onChange={(event) => setNewStart(event.target.value)}>
              {newSlots.map((slot) => {
                const resource = getFacilityResource(newType, newResourceId);
                const availability = resource
                  ? getSlotAvailability(newDefinition, resource, newDate, slot, reservations, new Date())
                  : null;
                const disabled = !availability || availability.status !== "available";
                return (
                  <option key={slot.start} value={slot.start} disabled={disabled}>
                    {slot.start}–{slot.end}
                    {availability?.status === "occupied"
                      ? " · Ocupado"
                      : availability?.status === "unavailable"
                        ? " · No disponible"
                        : ""}
                  </option>
                );
              })}
            </Select>
          </Field>
          {newSlot && (
            <div className="rounded-xl bg-stadio-gray-light p-3 text-xs text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
              <p className="font-bold text-stadio-black dark:text-white">
                {facilityLabel(newType)} · {getFacilityResource(newType, newResourceId)?.name}
              </p>
              <p className="mt-1">{formatDateShort(newDate)} · {newSlot.start}–{newSlot.end}</p>
            </div>
          )}
          {createError && (
            <p className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
              {createError}
            </p>
          )}
          <Button className="w-full" onClick={createReservation}>
            CREAR RESERVA
          </Button>
        </div>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Detalle de reserva">
        {detail && (
          <div className="space-y-4">
            <div className="rounded-xl bg-stadio-gray-light/50 p-4 dark:bg-white/5">
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {facilityLabel(detail.facilityType)} · {detail.resourceName}
              </p>
              <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                {clientById.get(detail.ownerId)?.name ?? "Cliente no encontrado"}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Fecha</p>
                <p className="font-semibold text-stadio-black dark:text-white">{formatDateLong(detail.date)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Horario</p>
                <p className="font-semibold text-stadio-black dark:text-white">{detail.start}–{detail.end}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Estado</p>
                <div className="mt-1">{statusBadge(detail, now)}</div>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Fecha de creación</p>
                <p className="font-semibold text-stadio-black dark:text-white">{formatCreatedAt(detail.createdAt)}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Pago</p>
                <p className="font-semibold text-stadio-black dark:text-white">Pagado</p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">Precio</p>
                <p className="font-semibold text-stadio-black dark:text-white">
                  {detail.price !== undefined ? `${detail.price.toLocaleString("es-ES")} €` : "—"}
                </p>
              </div>
            </div>
            {getFacilityReservationStatus(detail, now) === "confirmed" && (
              <Button variant="danger" className="w-full" onClick={() => setCancelTarget(detail)}>
                <Ban size={16} /> CANCELAR RESERVA
              </Button>
            )}
          </div>
        )}
      </Modal>

      <Confirmation
        open={!!cancelTarget}
        title="Cancelar reserva"
        message="La reserva se conservará en el histórico y dejará de ocupar la instalación. ¿Quieres continuar?"
        confirmLabel="Sí, cancelar"
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
        danger
      />
    </div>
  );
}
