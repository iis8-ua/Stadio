import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import {
  MONTHS_LONG,
  WEEKDAYS_SHORT,
  formatDateNumeric,
  formatDateShort,
  isDateKeyInRange,
  monthCells,
  parseLocalDateKey,
  toLocalDateKey,
} from "../utils/date";

interface DatePickerProps {
  /** Fecha ISO local YYYY-MM-DD. Cadena vacía = sin selección. */
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  min?: string;
  max?: string;
  /** Formato visible de la fecha. */
  displayFormat?: "short" | "numeric";
  /** Permite vaciar la fecha desde el selector. */
  clearable?: boolean;
  /** Integra el disparador en una barra sin borde propio. */
  bare?: boolean;
  /** Centra el contenido del disparador. */
  centered?: boolean;
}

/**
 * Selector de fecha con calendario propio.
 * Permite navegar por meses y años sin depender del widget del navegador.
 */
export function DatePicker({
  value,
  onChange,
  label,
  placeholder = "Selecciona una fecha",
  min,
  max,
  displayFormat = "short",
  clearable = true,
  bare = false,
  centered = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(() =>
    value ? parseLocalDateKey(value) : new Date()
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const selectedKey = value || null;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus();
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const openPicker = () => {
    if (!open) {
      setCursor(value ? parseLocalDateKey(value) : new Date());
    }
    setOpen((current) => !current);
  };

  const selectDay = (day: number) => {
    const key = toLocalDateKey(new Date(year, month, day, 12, 0, 0, 0));
    if (!isDateKeyInRange(key, min, max)) return;
    onChange(key);
    setOpen(false);
  };

  const goToToday = () => {
    const today = new Date();
    const key = toLocalDateKey(today);
    setCursor(today);
    if (isDateKeyInRange(key, min, max)) {
      onChange(key);
      setOpen(false);
    }
  };

  const currentYear = new Date().getFullYear();
  const minYear = Math.min(currentYear - 10, year);
  const maxYear = Math.max(currentYear + 10, year);
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, index) => minYear + index);
  const display = value
    ? displayFormat === "numeric"
      ? formatDateNumeric(value)
      : formatDateShort(value)
    : placeholder;

  return (
    <div ref={rootRef} className="relative">
      {label && (
        <span className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
          {label}
        </span>
      )}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={openPicker}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={label ? `${label}: ${display}` : display}
          className={`inline-flex min-w-0 flex-1 items-center gap-2 text-sm text-stadio-black transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500/40 dark:text-white ${
            centered ? "justify-center" : ""
          } ${
            bare
              ? "h-11 bg-transparent px-3 text-left hover:bg-stadio-gray-light/60 dark:hover:bg-white/10"
              : "h-10 rounded-lg border border-gray-200 bg-white px-3 text-left hover:border-stadio-red/50 dark:border-white/15 dark:bg-white/5"
          }`}
        >
          <CalendarDays size={16} className="shrink-0 text-stadio-red" />
          <span className={`truncate ${value ? "font-semibold" : "text-stadio-gray"}`}>{display}</span>
        </button>
        {clearable && value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light hover:text-stadio-red dark:text-white/50 dark:hover:bg-white/10"
            aria-label={`Limpiar ${label ?? "fecha"}`}
            title="Limpiar fecha"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {open && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-label={label ? `Calendario de ${label}` : "Calendario"}
          tabIndex={-1}
          className="absolute left-0 z-50 mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-200 bg-white p-3 shadow-xl focus:outline-none dark:border-white/15 dark:bg-stadio-black"
        >
          <div className="mb-3 flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
              className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
              aria-label="Mes anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
              <select
                value={month}
                onChange={(event) => setCursor(new Date(year, Number(event.target.value), 1))}
                aria-label="Mes"
                className="max-w-[7.5rem] rounded-md border border-gray-200 bg-white px-1.5 py-1 text-xs font-bold text-stadio-black focus:outline-none focus:ring-2 focus:ring-red-500/40 dark:border-white/15 dark:bg-stadio-black dark:text-white"
              >
                {MONTHS_LONG.map((name, index) => (
                  <option key={name} value={index}>{name}</option>
                ))}
              </select>
              <select
                value={year}
                onChange={(event) => setCursor(new Date(Number(event.target.value), month, 1))}
                aria-label="Año"
                className="rounded-md border border-gray-200 bg-white px-1.5 py-1 text-xs font-bold text-stadio-black focus:outline-none focus:ring-2 focus:ring-red-500/40 dark:border-white/15 dark:bg-stadio-black dark:text-white"
              >
                {years.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
              className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
              aria-label="Mes siguiente"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {WEEKDAYS_SHORT.map((weekday) => (
              <span key={weekday} className="pb-1 text-center text-[10px] font-bold uppercase text-stadio-gray">
                {weekday}
              </span>
            ))}
            {monthCells(year, month).map((day, index) => {
              if (day === null) return <span key={`empty-${index}`} />;
              const key = toLocalDateKey(new Date(year, month, day, 12, 0, 0, 0));
              const disabled = !isDateKeyInRange(key, min, max);
              const selected = key === selectedKey;
              const isToday = key === toLocalDateKey(new Date());
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => selectDay(day)}
                  disabled={disabled}
                  aria-pressed={selected}
                  aria-label={`${day} de ${MONTHS_LONG[month]} de ${year}`}
                  className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-stadio-red text-white"
                      : isToday
                        ? "border border-stadio-red/50 text-stadio-red hover:bg-stadio-red/10"
                        : disabled
                          ? "cursor-not-allowed text-stadio-gray/40 dark:text-white/20"
                          : "text-stadio-black hover:bg-stadio-gray-light dark:text-white/80 dark:hover:bg-white/10"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2 dark:border-white/10">
            <button
              type="button"
              onClick={goToToday}
              className="rounded-lg px-2 py-1 text-xs font-bold text-stadio-red hover:bg-stadio-red/10"
            >
              HOY
            </button>
            {clearable && value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
