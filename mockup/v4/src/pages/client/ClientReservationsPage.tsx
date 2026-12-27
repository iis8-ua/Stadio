import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  MapPin,
  Users,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { Modal } from "../../components/Modal";
import { EmptyState } from "../../components/EmptyState";
import { DatePicker } from "../../components/DatePicker";
import { MembershipRequiredNotice } from "../../components/MembershipSelector";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { addonForFacility } from "../../features/membership/membershipConfig";
import { useClientMembership } from "../../features/membership/membershipStore";
import {
  FACILITY_ORDER,
  getFacilityDefinition,
  getFacilityResource,
} from "../../features/facilities/facilityConfig";
import {
  generateFacilitySlots,
  getBookableDateKeys,
  getInitialBookableDate,
  getResourceDaySummary,
  getSlotAvailability,
  type FacilitySlot,
} from "../../features/facilities/availability";
import {
  createFacilityReservation,
  useFacilityReservations,
} from "../../features/facilities/reservations";
import { useSportsFacilityAssignments } from "../../features/sports/sportsFacilityAssignments";
import { getSportCourtBlocks } from "../../features/sports/sportsCourtBlocks";
import { formatDateLong, formatDateShort } from "../../utils/date";
import { useToast } from "../../hooks/useToast";
import type { FacilityReservation, FacilityType } from "../../types";

function resourceKindLabel(type: FacilityType, kind?: string): string {
  if (kind === "lenta") return "Calle lenta";
  if (kind === "normal") return type === "pool" ? "Calle normal" : "";
  if (kind === "cubierta") return "Cubierta";
  if (kind === "exterior") return "Exterior";
  return "";
}

function slotStatusLabel(
  status: "available" | "occupied" | "unavailable",
  capacity: number,
  remaining: number
): string {
  if (status === "available") {
    return capacity === 1 ? "Libre" : `${remaining}/${capacity} plazas`;
  }
  if (status === "occupied") {
    return capacity === 1 ? "Ocupado" : "Completo";
  }
  return "No reservable";
}

export function ClientReservationsPage() {
  const { notify } = useToast();
  const client = useCurrentClient();
  const reservations = useFacilityReservations();
  const facilityAssignments = useSportsFacilityAssignments();

  const [now, setNow] = useState(() => new Date());
  const [facilityType, setFacilityType] = useState<FacilityType>("padel");
  const [date, setDate] = useState(() => {
    const definition = getFacilityDefinition("padel");
    return getInitialBookableDate("padel", new Date(), definition.durationOptions?.[0]?.minutes);
  });
  const [resourceId, setResourceId] = useState(() => getFacilityDefinition("padel").resources[0].id);
  const [durationMinutes, setDurationMinutes] = useState(
    () => getFacilityDefinition("padel").durationOptions?.[0]?.minutes ?? getFacilityDefinition("padel").slotMinutes
  );
  const [selectedSlot, setSelectedSlot] = useState<FacilitySlot | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [lastCreated, setLastCreated] = useState<FacilityReservation | null>(null);

  const membership = useClientMembership(client.id);
  const requiredAddon = addonForFacility(facilityType);
  const bookingBlocked = Boolean(requiredAddon) && !membership.addons.includes(requiredAddon!);
  const definition = getFacilityDefinition(facilityType);
  const resource = getFacilityResource(facilityType, resourceId) ?? definition.resources[0];
  const durationOptions = definition.durationOptions ?? [
    { minutes: definition.slotMinutes, price: definition.price },
  ];
  const activeDuration =
    durationOptions.find((option) => option.minutes === durationMinutes) ?? durationOptions[0];
  const bookableDates = getBookableDateKeys(facilityType, now, durationMinutes);
  const slots = generateFacilitySlots(definition, durationMinutes);

  // Mantiene la ventana de 48 h actualizada sin recargar la página.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Si el día guardado deja de ser válido (paso del tiempo), se usa el primero válido.
  const effectiveDate = bookableDates.includes(date) ? date : (bookableDates[0] ?? date);
  const currentDateIndex = bookableDates.indexOf(effectiveDate);
  const canGoPreviousDay = currentDateIndex > 0;
  const canGoNextDay = currentDateIndex >= 0 && currentDateIndex < bookableDates.length - 1;

  const moveDate = (offset: number) => {
    const nextDate = bookableDates[currentDateIndex + offset];
    if (nextDate) changeDate(nextDate);
  };

  const classBlocks = getSportCourtBlocks(
    effectiveDate,
    effectiveDate,
    facilityAssignments
  );

  const slotRows = slots.map((slot) => ({
    slot,
    availability: getSlotAvailability(
      definition,
      resource,
      effectiveDate,
      slot,
      reservations,
      now,
      classBlocks
    ),
  }));

  const resourceSummaries = definition.resources.map((item) => ({
    resource: item,
    summary: getResourceDaySummary(
      definition,
      item,
      effectiveDate,
      reservations,
      now,
      durationMinutes,
      classBlocks
    ),
  }));

  const availableSlots = slotRows.filter((row) => row.availability.status === "available").length;
  const selectionMatchesContext =
    Boolean(selectedSlot) && selectedDate === effectiveDate && selectedResourceId === resource.id;
  const selectedAvailability =
    selectedSlot && selectionMatchesContext
      ? getSlotAvailability(
          definition,
          resource,
          effectiveDate,
          selectedSlot,
          reservations,
          now,
          classBlocks
        )
      : null;
  const selectionValid = Boolean(selectedSlot && selectedAvailability?.status === "available");
  const activeSelection = selectionValid ? selectedSlot : null;

  const clearSelection = () => {
    setSelectedSlot(null);
    setSelectedDate(null);
    setSelectedResourceId(null);
  };

  const changeFacility = (type: FacilityType) => {
    const nextDefinition = getFacilityDefinition(type);
    const nextDuration = nextDefinition.durationOptions?.[0]?.minutes ?? nextDefinition.slotMinutes;
    const current = new Date();
    setFacilityType(type);
    setResourceId(nextDefinition.resources[0].id);
    setDurationMinutes(nextDuration);
    setNow(current);
    setDate(getInitialBookableDate(type, current, nextDuration));
    clearSelection();
    setLastCreated(null);
    setConfirmError("");
  };

  const changeDate = (nextDate: string) => {
    setDate(nextDate);
    clearSelection();
    setLastCreated(null);
    setConfirmError("");
  };

  const changeResource = (nextResourceId: string) => {
    setResourceId(nextResourceId);
    clearSelection();
    setLastCreated(null);
    setConfirmError("");
  };

  const changeDuration = (nextDuration: number) => {
    const current = new Date();
    setDurationMinutes(nextDuration);
    setNow(current);
    setDate(getInitialBookableDate(facilityType, current, nextDuration));
    clearSelection();
    setLastCreated(null);
    setConfirmError("");
  };

  const selectSlot = (slot: FacilitySlot) => {
    if (bookingBlocked) {
      notify("Tu tipo de socio no incluye esta instalación. Activa el complemento en recepción.", "warning");
      return;
    }
    const availability = getSlotAvailability(
      definition,
      resource,
      effectiveDate,
      slot,
      reservations,
      now,
      classBlocks
    );
    if (availability.status !== "available") return;
    setSelectedSlot(slot);
    setSelectedDate(effectiveDate);
    setSelectedResourceId(resource.id);
    setLastCreated(null);
    setConfirmError("");
  };

  const confirmReservation = () => {
    if (!activeSelection) return;
    if (bookingBlocked) {
      setConfirmError("Tu tipo de socio no incluye esta instalación.");
      notify("Tu tipo de socio no incluye esta instalación. Activa el complemento en recepción.", "warning");
      return;
    }

    // La validación se repite con la hora real del momento de confirmar.
    const result = createFacilityReservation(
      {
        facilityType,
        resourceId: resource.id,
        date: effectiveDate,
        start: activeSelection.start,
        end: activeSelection.end,
      },
      client.id,
      new Date()
    );

    if (!result.ok) {
      setConfirmError(result.message);
      setNow(new Date());
      notify(result.message, "warning");
      return;
    }

    setConfirmOpen(false);
    setConfirmError("");
    clearSelection();
    setLastCreated(result.reservation);
    setNow(new Date());
    notify("Reserva confirmada y pagada.", "success");
  };

  const priceLabel =
    activeDuration?.price !== undefined
      ? `${activeDuration.price.toLocaleString("es-ES")} €`
      : "Precio no configurado";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Reservas</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Consulta la disponibilidad y reserva instalaciones del club.
        </p>
      </div>

      {lastCreated && (
        <Card className="border-stadio-green/30 bg-green-50/60 dark:bg-green-950/20">
          <CardBody className="flex items-start gap-3">
            <CheckCircle2 size={22} className="mt-0.5 shrink-0 text-stadio-green" />
            <div>
              <p className="text-sm font-bold text-stadio-black dark:text-white">Reserva registrada</p>
              <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                {getFacilityDefinition(lastCreated.facilityType).name} · {lastCreated.resourceName} ·{" "}
                {formatDateShort(lastCreated.date)} · {lastCreated.start}–{lastCreated.end}. Pagada.
              </p>
            </div>
          </CardBody>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {FACILITY_ORDER.map((type) => {
          const item = getFacilityDefinition(type);
          const active = facilityType === type;
          const typeAddon = addonForFacility(type);
          const locked = Boolean(typeAddon) && !membership.addons.includes(typeAddon!);
          return (
            <button
              key={type}
              type="button"
              onClick={() => changeFacility(type)}
              aria-pressed={active}
              className={`rounded-xl border px-4 py-3 text-sm font-extrabold transition-colors ${
                active
                  ? "border-stadio-red bg-stadio-red text-white"
                  : "border-gray-200 bg-white text-stadio-black hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              }`}
            >
              {item.name}
              {locked && (
                <span className={`mt-0.5 block text-[10px] font-semibold ${active ? "text-white/70" : "text-stadio-gray"}`}>
                  Requiere complemento
                </span>
              )}
            </button>
          );
        })}
      </div>

      {bookingBlocked && requiredAddon && (
        <MembershipRequiredNotice addon={requiredAddon} />
      )}

      {bookableDates.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title="No hay fechas disponibles"
              message="Ahora mismo no quedan intervalos dentro de las próximas 48 horas."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="flex w-full items-stretch rounded-xl border border-gray-200 bg-white dark:border-white/15 dark:bg-white/5">
          <button
            type="button"
            onClick={() => moveDate(-1)}
            disabled={!canGoPreviousDay}
            aria-label="Día anterior"
            className="grid w-14 shrink-0 place-items-center rounded-l-xl border-r border-gray-200 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/15 dark:text-white/70 dark:hover:bg-white/10"
          >
            <ChevronLeft size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <DatePicker
              value={effectiveDate}
              onChange={changeDate}
              min={bookableDates[0]}
              max={bookableDates[bookableDates.length - 1]}
              displayFormat="numeric"
              clearable={false}
              bare
              centered
              placeholder="Selecciona fecha"
            />
          </div>
          <button
            type="button"
            onClick={() => moveDate(1)}
            disabled={!canGoNextDay}
            aria-label="Día siguiente"
            className="grid w-14 shrink-0 place-items-center rounded-r-xl border-l border-gray-200 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/15 dark:text-white/70 dark:hover:bg-white/10"
          >
            <ChevronRight size={22} />
          </button>
        </div>
      )}

      <Card>
        <CardHeader
          title="RECURSO"
          subtitle={formatDateLong(effectiveDate)}
          action={<MapPin size={18} className="text-stadio-gray" />}
        />
        <CardBody>
          <div className={`grid gap-3 ${definition.resources.length === 1 ? "grid-cols-1" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {resourceSummaries.map(({ resource: item, summary }) => {
              const active = item.id === resource.id;
              const kind = resourceKindLabel(facilityType, item.kind);
              const occupancyPct =
                summary.totalSlots > 0
                  ? Math.round(((summary.totalSlots - summary.availableSlots) / summary.totalSlots) * 100)
                  : 100;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeResource(item.id)}
                  aria-pressed={active}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                      : "border-gray-100 bg-white hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-stadio-black dark:text-white">{item.name}</p>
                      {kind && (
                        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-stadio-gray dark:text-white/40">
                          {kind}
                        </p>
                      )}
                    </div>
                    <Badge variant={summary.availableSlots === 0 ? "neutral" : "success"}>
                      {summary.availableSlots === 0 ? "Completo" : `${summary.availableSlots} huecos`}
                    </Badge>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                    <div
                      className={`h-full rounded-full ${occupancyPct >= 100 ? "bg-stadio-red" : "bg-stadio-green"}`}
                      style={{ width: `${Math.min(100, occupancyPct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {durationOptions.length > 1 && (
            <div className="mt-4 border-t border-gray-100 pt-3 dark:border-white/10">
              <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                Duración de la reserva
              </p>
              <div className="flex flex-wrap gap-2">
                {durationOptions.map((option) => {
                  const active = option.minutes === durationMinutes;
                  return (
                    <button
                      key={option.minutes}
                      type="button"
                      onClick={() => changeDuration(option.minutes)}
                      aria-pressed={active}
                      className={`rounded-xl border px-4 py-2 text-left transition-colors ${
                        active
                          ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                          : "border-gray-200 bg-white hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
                      }`}
                    >
                      <span className="block text-sm font-extrabold text-stadio-black dark:text-white">
                        {option.minutes} min
                      </span>
                      <span className={`block text-xs font-semibold ${active ? "text-stadio-red" : "text-stadio-gray dark:text-white/50"}`}>
                        {option.price !== undefined
                          ? `${option.price.toLocaleString("es-ES")} €`
                          : "Precio no configurado"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {facilityType === "pool" && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-stadio-gray dark:text-white/50">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-stadio-green" /> Calle lenta
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-stadio-blue" /> Calle normal
              </span>
              <span>Aforo máximo: 6 personas por calle e intervalo.</span>
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <Card>
          <CardHeader
            title="HORARIOS"
            subtitle={`${resource.name} · ${formatDateShort(effectiveDate)} · ${durationMinutes} min`}
            action={
              <Badge variant={availableSlots === 0 ? "warning" : "success"}>
                {availableSlots} {availableSlots === 1 ? "disponible" : "disponibles"}
              </Badge>
            }
          />
          <CardBody className="space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-stadio-gray dark:text-white/50">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-green-500 bg-green-50 dark:bg-green-950/40" /> Disponible
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-stadio-red" /> Seleccionado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-stadio-gray-light dark:bg-white/15" /> Ocupado / completo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-gray-300 dark:border-white/25" /> No reservable
              </span>
            </div>

            {slots.length === 0 ? (
              <EmptyState title="Sin horarios" message="Esta instalación no tiene intervalos configurados." />
            ) : (
              <>
                {availableSlots === 0 && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/60 px-3.5 py-2.5 text-xs text-stadio-gray-dark dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-white/60">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-stadio-amber" />
                    <p>
                      No quedan horarios disponibles para {resource.name} el {formatDateShort(effectiveDate)}. Prueba otro
                      recurso, otra fecha u otra instalación.
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                  {slotRows.map(({ slot, availability }) => {
                    const selected = activeSelection?.start === slot.start && activeSelection?.end === slot.end;
                    const disabled = bookingBlocked || availability.status !== "available";
                    const label = slotStatusLabel(
                      availability.status,
                      availability.capacity,
                      availability.remaining
                    );

                    return (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => selectSlot(slot)}
                        disabled={disabled}
                        aria-pressed={selected}
                        aria-label={`${slot.start} a ${slot.end}: ${selected ? "seleccionado" : label}`}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? "border-stadio-red bg-stadio-red text-white"
                            : availability.status === "available"
                              ? "border-gray-200 bg-white text-stadio-black hover:border-stadio-red/50 dark:border-white/15 dark:bg-white/5 dark:text-white"
                              : availability.status === "occupied"
                                ? "cursor-not-allowed border-gray-100 bg-stadio-gray-light text-stadio-gray dark:border-white/5 dark:bg-white/[0.03] dark:text-white/30"
                                : "cursor-not-allowed border-dashed border-gray-200 bg-transparent text-stadio-gray/70 dark:border-white/10 dark:text-white/25"
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold">{slot.start}</span>
                          <Clock size={13} className={selected ? "text-white/70" : "text-stadio-gray"} />
                        </span>
                        <span className={`mt-0.5 block text-[11px] font-semibold ${selected ? "text-white/80" : ""}`}>
                          {slot.end}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card className="h-fit lg:sticky lg:top-24">
          <CardHeader
            title="TU RESERVA"
            subtitle="Revisa los datos antes de continuar"
            action={<CalendarDays size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            {activeSelection ? (
              <>
                <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-stadio-gray">Instalación</p>
                  <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">
                    {definition.name} · {resource.name}
                  </p>
                </div>
                <div className="space-y-2.5 text-sm">
                  <SummaryLine icon={CalendarDays} label="Fecha" value={formatDateLong(effectiveDate)} />
                  <SummaryLine icon={Clock} label="Horario" value={`${activeSelection.start}–${activeSelection.end}`} />
                  <SummaryLine icon={Users} label="Duración" value={`${activeSelection.durationMinutes} minutos`} />
                  <SummaryLine icon={CreditCard} label="Precio" value={priceLabel} muted={activeDuration?.price === undefined} />
                </div>
                <Button className="w-full" onClick={() => setConfirmOpen(true)} disabled={!activeSelection}>
                  CONTINUAR AL PAGO <ArrowRight size={16} />
                </Button>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 p-5 text-center dark:border-white/15">
                <CalendarDays size={24} className="mx-auto text-stadio-gray" />
                <p className="mt-2 text-sm font-bold text-stadio-black dark:text-white">
                  Selecciona un horario
                </p>
                <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                  Elige una fecha, un recurso y uno de los intervalos disponibles.
                </p>
              </div>
            )}

          </CardBody>
        </Card>
      </div>

      <Modal
        open={confirmOpen && Boolean(activeSelection)}
        onClose={() => setConfirmOpen(false)}
        title="Confirmar y pagar"
      >
        {activeSelection && (
          <div className="space-y-4">
            <div className="rounded-xl bg-stadio-gray-light p-4 dark:bg-white/5">
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {definition.name} · {resource.name}
              </p>
              <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                {formatDateLong(effectiveDate)} · {activeSelection.start}–{activeSelection.end} · {activeSelection.durationMinutes} min
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <SummaryLine icon={MapPin} label="Recurso" value={resource.name} />
              <SummaryLine icon={CreditCard} label="Precio" value={priceLabel} muted={activeDuration?.price === undefined} />
            </div>

            {confirmError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <p>{confirmError}</p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                CANCELAR
              </Button>
              <Button onClick={confirmReservation}>CONFIRMAR Y PAGAR</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function SummaryLine({
  icon: Icon,
  label,
  value,
  muted,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-[11px] text-stadio-gray">{label}</p>
        <p className={`truncate font-bold ${muted ? "text-stadio-gray-dark dark:text-white/50" : "text-stadio-black dark:text-white"}`}>
          {value}
        </p>
      </div>
    </div>
  );
}
