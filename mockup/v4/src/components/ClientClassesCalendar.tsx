import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CheckCircle2, Lock, XCircle, CalendarCheck } from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardBody } from "./Card";
import { Confirmation } from "./Confirmation";
import { getBookingForClass, cancelBooking } from "../features/bookings/clientBookings";
import { getClassBookingLimit } from "../features/classes/classBookingWindow";
import { dateToKey } from "../data/classes";
import { useCurrentClient } from "../features/auth/useCurrentClient";
import { addonForClass, getMembershipAddon } from "../features/membership/membershipConfig";
import { useClientMembership } from "../features/membership/membershipStore";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useSwipe } from "../hooks/useSwipe";
import type { GymClass, Booking } from "../types";

const TODAY = new Date();
const CURRENT_YEAR = TODAY.getFullYear();
const CURRENT_MONTH = TODAY.getMonth();
const CURRENT_DAY = TODAY.getDate();
const TODAY_START = new Date(CURRENT_YEAR, CURRENT_MONTH, CURRENT_DAY);
const MAX_DATE = getClassBookingLimit(TODAY);
const MAX_YEAR = MAX_DATE.getFullYear();
const MAX_MONTH = MAX_DATE.getMonth();
const MAX_DAY = MAX_DATE.getDate();
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const MONTHS_SHORT = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const MIN_SELECTABLE_DAY = (y: number, m: number) =>
  y === CURRENT_YEAR && m === CURRENT_MONTH ? CURRENT_DAY : 1;
const MAX_SELECTABLE_DAY = (y: number, m: number) =>
  y === MAX_YEAR && m === MAX_MONTH ? MAX_DAY : new Date(y, m + 1, 0).getDate();
const MIN_SELECTABLE_MONTH = (y: number) => (y === CURRENT_YEAR ? CURRENT_MONTH : 0);
const MAX_SELECTABLE_MONTH = (y: number) => (y === MAX_YEAR ? MAX_MONTH : 11);
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

type View = "month" | "week" | "day";

const selectClass =
  "rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-stadio-black px-3 py-1.5 text-sm font-semibold text-stadio-black dark:text-white focus:outline-none focus:ring-2 focus:ring-stadio-red/40";

function classesOnDate(classes: GymClass[], date: Date): GymClass[] {
  const key = dateToKey(date);
  return classes.filter((c) => c.date === key);
}

function mondayOf(d: Date): Date {
  const day = (d.getDay() + 6) % 7;
  const out = new Date(d);
  out.setDate(d.getDate() - day);
  out.setHours(12, 0, 0, 0);
  return out;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(d.getDate() + n);
  return out;
}

function fmtDay(d: Date): string {
  const s = d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Color del chip de clase según su estado: reservada, completa o disponible. */
function chipClass(c: GymClass, booked: boolean): string {
  if (booked) return "border-stadio-green/50 bg-stadio-green-bg dark:border-green-900/40 dark:bg-green-950/40";
  if (c.booked >= c.capacity) return "border-stadio-red/40 bg-stadio-red/10 dark:border-red-900/40 dark:bg-red-950/40";
  return "border-gray-100 bg-white hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5";
}

function ClassChip({
  gymClass,
  onOpen,
}: {
  gymClass: GymClass;
  onOpen: () => void;
}) {
  const booked = Boolean(getBookingForClass(gymClass.id, gymClass.day));

  return (
    <div
      className={`relative rounded-lg border p-1.5 transition-colors ${chipClass(gymClass, booked)}`}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
        className="block w-full text-left"
        title={gymClass.name}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold text-stadio-red">{gymClass.time}</span>
          {booked && <CheckCircle2 size={10} className="text-stadio-green" />}
        </div>
        <p className="truncate text-[11px] font-bold text-stadio-black dark:text-white">
          {gymClass.name}
        </p>
        <p className="truncate text-[10px] text-stadio-gray">
          {gymClass.trainer} · {gymClass.booked}/{gymClass.capacity}
        </p>
      </button>
    </div>
  );
}

interface Props {
  classes: GymClass[];
}

export function ClientClassesCalendar({ classes }: Props) {
  const isMobile = !useMediaQuery("(min-width: 640px)");
  const [view, setView] = useState<View>(isMobile ? "day" : "month");
  const [year, setYear] = useState(CURRENT_YEAR);
  const [monthIndex, setMonthIndex] = useState(CURRENT_MONTH);
  const [day, setDay] = useState(CURRENT_DAY);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  const navigate = useNavigate();
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);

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

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const safeDay = Math.min(
    Math.max(day, MIN_SELECTABLE_DAY(year, monthIndex)),
    MAX_SELECTABLE_DAY(year, monthIndex)
  );
  const focused = new Date(year, monthIndex, safeDay);

  const clampDay = (y: number, m: number, value: number) =>
    Math.min(Math.max(value, MIN_SELECTABLE_DAY(y, m)), MAX_SELECTABLE_DAY(y, m));

  const canGoPrev =
    view === "month"
      ? !(year === CURRENT_YEAR && monthIndex === CURRENT_MONTH)
      : addDays(focused, view === "week" ? -7 : -1).getTime() >= TODAY_START.getTime();

  const canGoNext =
    view === "month"
      ? !(year === MAX_YEAR && monthIndex === MAX_MONTH)
      : view === "week"
        ? mondayOf(addDays(focused, 7)).getTime() <= MAX_DATE.getTime()
        : addDays(focused, 1).getTime() <= MAX_DATE.getTime();

  const goToday = () => {
    setYear(CURRENT_YEAR);
    setMonthIndex(CURRENT_MONTH);
    setDay(CURRENT_DAY);
    setPickerOpen(false);
  };

  const goPrev = () => {
    if (!canGoPrev) return;
    if (view === "day") {
      const d = addDays(focused, -1);
      if (d.getTime() < TODAY_START.getTime()) return;
      setYear(d.getFullYear()); setMonthIndex(d.getMonth()); setDay(d.getDate());
    } else if (view === "week") {
      const d = addDays(focused, -7);
      if (d.getTime() < TODAY_START.getTime()) return;
      setYear(d.getFullYear()); setMonthIndex(d.getMonth()); setDay(d.getDate());
    } else if (monthIndex === 0) {
      if (year <= CURRENT_YEAR) return;
      setMonthIndex(11);
      setYear((y) => Math.max(CURRENT_YEAR, y - 1));
    } else {
      if (year === CURRENT_YEAR && monthIndex <= CURRENT_MONTH) return;
      setMonthIndex((m) => m - 1);
    }
  };

  const goNext = () => {
    if (!canGoNext) return;
    if (view === "day") {
      const d = addDays(focused, 1);
      if (d.getTime() > MAX_DATE.getTime()) return;
      setYear(d.getFullYear()); setMonthIndex(d.getMonth()); setDay(d.getDate());
    } else if (view === "week") {
      const d = addDays(focused, 7);
      if (mondayOf(d).getTime() > MAX_DATE.getTime()) return;
      const target = d.getTime() > MAX_DATE.getTime() ? MAX_DATE : d;
      setYear(target.getFullYear()); setMonthIndex(target.getMonth()); setDay(target.getDate());
    } else if (year === MAX_YEAR && monthIndex === MAX_MONTH) {
      return;
    } else if (monthIndex === 11) {
      setMonthIndex(0);
      setYear((y) => Math.min(MAX_YEAR, y + 1));
    } else {
      setMonthIndex((m) => m + 1);
    }
  };

  const swipe = useSwipe(goNext, goPrev);

  const changeMonth = (m: number) => {
    if (m < MIN_SELECTABLE_MONTH(year) || m > MAX_SELECTABLE_MONTH(year)) return;
    setMonthIndex(m);
    setDay((d) => clampDay(year, m, d));
  };
  const changeYear = (y: number) => {
    if (y < CURRENT_YEAR || y > MAX_YEAR) return;
    const minMonth = MIN_SELECTABLE_MONTH(y);
    const maxMonth = MAX_SELECTABLE_MONTH(y);
    const nextMonth = Math.min(Math.max(monthIndex, minMonth), maxMonth);
    setYear(y);
    setMonthIndex(nextMonth);
    setDay((d) => clampDay(y, nextMonth, d));
  };

  const isMonthAllowed = (y: number, m: number) =>
    y >= CURRENT_YEAR &&
    y <= MAX_YEAR &&
    m >= MIN_SELECTABLE_MONTH(y) &&
    m <= MAX_SELECTABLE_MONTH(y);

  const openClass = (c: GymClass) => {
    navigate(`/client/bookings/${c.id}`);
  };

  const confirmCancel = () => {
    if (!cancelTarget) return;
    cancelBooking(cancelTarget.id);
    setCancelTarget(null);
    setTick((t) => t + 1);
  };

  const bookingAction = (c: GymClass) => {
    const booking = getBookingForClass(c.id, c.day);
    if (booking) {
      return (
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-stadio-green">
            <CheckCircle2 size={14} /> Reservado
          </span>
          <button
            onClick={() => setCancelTarget(booking)}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <XCircle size={14} /> CANCELAR
          </button>
        </div>
      );
    }
    if (c.booked >= c.capacity) return <Badge variant="error">Clase completa</Badge>;
    const requiredAddon = addonForClass(c.name) ?? addonForClass(c.id);
    if (requiredAddon && !membership.addons.includes(requiredAddon)) {
      const label = getMembershipAddon(requiredAddon)?.label ?? requiredAddon;
      return (
        <Badge variant="warning">
          <Lock size={11} /> Requiere {label}
        </Badge>
      );
    }
    return (
      <Button size="sm" onClick={() => openClass(c)}>
        <CalendarCheck size={14} /> RESERVAR
      </Button>
    );
  };

  const renderMonth = () => {
    const lead = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const cells: (number | null)[] = [...Array.from({ length: lead }, () => null), ...days];
    while (cells.length % 7 !== 0) cells.push(null);

    return (
      <div className="overflow-x-auto">
      <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="pb-1 text-center text-xs font-bold uppercase tracking-wider text-stadio-gray">
            {w}
          </div>
        ))}
        {cells.map((d, idx) => {
          if (!d) return <div key={`empty-${idx}`} className="min-h-[92px] rounded-xl border border-transparent" />;
          const cellDate = new Date(year, monthIndex, d);
          const isPast = cellDate.getTime() < TODAY_START.getTime();
          const isBeyond = cellDate.getTime() > MAX_DATE.getTime();
          const isDisabled = isPast || isBeyond;
          const isToday = cellDate.getFullYear() === CURRENT_YEAR && cellDate.getMonth() === CURRENT_MONTH && cellDate.getDate() === CURRENT_DAY;
          return (
            <div
              key={d}
              onClick={() => { if (view === "month" && !isDisabled) { setDay(d); setView("day"); } }}
              className={`min-h-[92px] rounded-xl border p-2 transition-colors ${
                isDisabled
                  ? "cursor-not-allowed border-gray-100/50 bg-stadio-gray-light/50 dark:border-white/5 dark:bg-white/[0.02]"
                  : "cursor-pointer hover:border-stadio-red/50"
              } ${
                isToday
                  ? "border-stadio-red/60 bg-stadio-red/5 dark:bg-red-950/30"
                  : "border-gray-100 dark:border-white/10 bg-white dark:bg-white/5"
              }`}
            >
              <p className={`text-xs font-bold ${isToday ? "text-stadio-red" : isDisabled ? "text-stadio-gray/60 dark:text-white/30" : "text-stadio-black dark:text-white"}`}>
                {d}
              </p>
              {!isDisabled && (
                <div className="mt-1.5 space-y-1">
                  {classesOnDate(classes, cellDate).map((c) => (
                    <ClassChip
                      key={c.id}
                      gymClass={c}
                      onOpen={() => openClass(c)}
                    />
                  ))}
                  {classesOnDate(classes, cellDate).length === 0 && (
                    <p className="text-[10px] text-stadio-gray dark:text-white/30">Sin clases</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>
    );
  };

  const renderWeek = () => {
    const monday = mondayOf(focused);
    return (
      <div className="overflow-x-auto">
      <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="pb-1 text-center text-xs font-bold uppercase tracking-wider text-stadio-gray">
            {w}
          </div>
        ))}
        {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => {
          const isToday = d.getFullYear() === CURRENT_YEAR && d.getMonth() === CURRENT_MONTH && d.getDate() === CURRENT_DAY;
          const isPast = d.getTime() < TODAY_START.getTime();
          const isBeyond = d.getTime() > MAX_DATE.getTime();
          const isDisabled = isPast || isBeyond;
          const dayClasses = classesOnDate(classes, d);
          return (
            <div
              key={d.toISOString()}
              onClick={() => { if (!isDisabled) { setYear(d.getFullYear()); setMonthIndex(d.getMonth()); setDay(d.getDate()); setView("day"); } }}
              className={`min-h-[92px] rounded-xl border p-2 transition-colors ${
                isDisabled
                  ? "cursor-not-allowed border-gray-100/50 bg-stadio-gray-light/50 dark:border-white/5 dark:bg-white/[0.02]"
                  : isToday ? "cursor-pointer border-stadio-red/60 bg-stadio-red/5 dark:bg-red-950/30"
                  : "cursor-pointer border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 hover:border-stadio-red/50"
              }`}
            >
              <p className={`text-xs font-bold ${isToday ? "text-stadio-red" : isDisabled ? "text-stadio-gray/60 dark:text-white/30" : "text-stadio-black dark:text-white"}`}>
                {d.getDate()}
              </p>
              {!isDisabled && (
                <div className="mt-1.5 space-y-1">
                  {dayClasses.map((c) => (
                    <ClassChip
                      key={c.id}
                      gymClass={c}
                      onOpen={() => openClass(c)}
                    />
                  ))}
                  {dayClasses.length === 0 && (
                    <p className="text-[10px] text-stadio-gray dark:text-white/30">Sin clases</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>
    );
  };

  const renderDay = () => {
    const dayClasses = classesOnDate(classes, focused);
    return (
      <div className="space-y-2">
        {dayClasses.length === 0 && (
          <p className="rounded-xl border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 p-6 text-center text-sm text-stadio-gray dark:text-white/50">
            No hay clases el {fmtDay(focused)}.
          </p>
        )}
        {dayClasses.map((c) => (
          <div
            key={c.id}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-3 hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5"
            onClick={() => openClass(c)}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-14 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-xs font-extrabold text-stadio-red">
                {c.time}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-stadio-black dark:text-white">{c.name}</p>
                <p className="text-xs text-stadio-gray">{c.trainer} · {c.room} · {c.duration}</p>
              </div>
            </div>
            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
              {bookingAction(c)}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <Card>
      <div className="flex flex-col gap-3 rounded-t-2xl p-4 pt-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-gray-200 dark:border-white/10 bg-white dark:bg-stadio-black p-1">
            {(["month", "week", "day"] as View[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition-colors ${
                  view === v
                    ? "bg-stadio-red text-white"
                    : "text-stadio-gray-dark dark:text-white/60 hover:bg-stadio-gray-light dark:hover:bg-white/10"
                }`}
              >
                {v === "month" ? "Mes" : v === "week" ? "Semana" : "Día"}
              </button>
            ))}
          </div>
          <button
            onClick={goPrev}
            disabled={!canGoPrev}
            className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-35 dark:text-white/60 dark:hover:bg-white/10"
            aria-label="Anterior"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={goNext}
            disabled={!canGoNext}
            className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-35 dark:text-white/60 dark:hover:bg-white/10"
            aria-label="Siguiente"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view === "day" && (
            <select
              aria-label="Día"
              value={safeDay}
              onChange={(e) => setDay(Number(e.target.value))}
              className={selectClass}
            >
              {Array.from(
                {
                  length:
                    MAX_SELECTABLE_DAY(year, monthIndex) -
                    MIN_SELECTABLE_DAY(year, monthIndex) +
                    1,
                },
                (_, i) => MIN_SELECTABLE_DAY(year, monthIndex) + i
              ).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setPickerOpen((open) => !open)}
              aria-expanded={pickerOpen}
              aria-haspopup="dialog"
              className={`${selectClass} inline-flex items-center gap-2`}
            >
              {MONTHS[monthIndex]} {year}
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
                    onClick={() => changeYear(year - 1)}
                    disabled={year <= CURRENT_YEAR}
                    aria-label="Año anterior"
                    className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-30 dark:text-white/60 dark:hover:bg-white/10"
                  >
                    <ChevronsLeft size={17} />
                  </button>
                  <span className="text-sm font-extrabold text-stadio-black dark:text-white">
                    {year}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeYear(year + 1)}
                    disabled={year >= MAX_YEAR}
                    aria-label="Año siguiente"
                    className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-30 dark:text-white/60 dark:hover:bg-white/10"
                  >
                    <ChevronsRight size={17} />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTHS_SHORT.map((label, index) => {
                    const allowed = isMonthAllowed(year, index);
                    const active = index === monthIndex;
                    return (
                      <button
                        key={label}
                        type="button"
                        disabled={!allowed}
                        onClick={() => {
                          changeMonth(index);
                          setPickerOpen(false);
                        }}
                        aria-pressed={active}
                        className={`rounded-lg px-2 py-2 text-xs font-bold transition-colors ${
                          active
                            ? "bg-stadio-red text-white"
                            : allowed
                              ? "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                              : "cursor-not-allowed text-stadio-gray/40 dark:text-white/20"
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
          <Button variant="secondary" size="sm" onClick={goToday}>
            HOY
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 pb-2 text-[11px] font-semibold text-stadio-gray dark:text-white/50">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-gray-200 bg-white dark:border-white/15 dark:bg-white/5" /> Disponible
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-stadio-green/50 bg-stadio-green-bg dark:bg-green-950/50" /> Reservada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-stadio-red/40 bg-stadio-red/10 dark:bg-red-950/50" /> Completa
        </span>
      </div>

      <CardBody {...(view === "day" ? swipe : {})}>
        {view === "month" && renderMonth()}
        {view === "week" && renderWeek()}
        {view === "day" && renderDay()}
      </CardBody>

      <Confirmation
        open={cancelTarget !== null}
        title="Cancelar reserva"
        message={`¿Quieres cancelar tu plaza en ${cancelTarget?.className} (${cancelTarget?.date} · ${cancelTarget?.time})?`}
        confirmLabel="Sí, cancelar"
        danger
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </Card>
  );
}