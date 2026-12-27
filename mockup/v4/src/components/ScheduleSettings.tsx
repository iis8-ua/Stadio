import { useState } from "react";
import {
  Ban,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardBody, CardHeader } from "./Card";
import { Confirmation } from "./Confirmation";
import { Field, Input } from "./Input";
import { useToast } from "../hooks/useToast";
import {
  updateGymSettings,
  useGymSettings,
  validateHoliday,
  validateWeek,
  type DayHours,
  type Holiday,
  type TimeInterval,
} from "../features/settings/gymSettings";
import { appendAudit } from "../features/settings/auditLog";

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const MONTHS = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
const WEEKDAY_SHORT = ["L", "M", "X", "J", "V", "S", "D"];

let holidaySequence = 0;

function cloneWeek(week: DayHours[]): DayHours[] {
  return week.map((day) => ({ ...day, intervals: day.intervals.map((item) => ({ ...item })) }));
}

function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function nextHolidayId(date: string): string {
  holidaySequence += 1;
  return `holiday-${date}-${holidaySequence}`;
}

function emptyHoliday(date: string): Holiday {
  return { id: "", date, description: "", open: "10:00", close: "14:00", closed: false };
}

export function ScheduleSettings() {
  const settings = useGymSettings();
  const { notify } = useToast();
  const [week, setWeek] = useState<DayHours[]>(() => cloneWeek(settings.week));
  const [holidays, setHolidays] = useState<Holiday[]>(() => settings.holidays.map((item) => ({ ...item })));
  const [holidayDraft, setHolidayDraft] = useState<Holiday>(() => emptyHoliday(""));
  const [editingHoliday, setEditingHoliday] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const dirty =
    JSON.stringify({ week, holidays }) !== JSON.stringify({ week: settings.week, holidays: settings.holidays });

  const updateDay = (index: number, nextDay: DayHours) => {
    setWeek((current) =>
      current.map((day, position) => {
        if (position !== index) return day;
        const open = nextDay.intervals[0]?.open ?? nextDay.open;
        const close = nextDay.intervals[nextDay.intervals.length - 1]?.close ?? nextDay.close;
        return { ...nextDay, open, close };
      })
    );
  };

  const updateInterval = (dayIndex: number, intervalIndex: number, patch: Partial<TimeInterval>) => {
    const day = week[dayIndex];
    const intervals = day.intervals.map((item, index) =>
      index === intervalIndex ? { ...item, ...patch } : item
    );
    updateDay(dayIndex, { ...day, intervals });
  };

  const addInterval = (dayIndex: number) => {
    const day = week[dayIndex];
    updateDay(dayIndex, {
      ...day,
      intervals: [...day.intervals, { open: "17:00", close: "21:00" }],
    });
  };

  const removeInterval = (dayIndex: number, intervalIndex: number) => {
    const day = week[dayIndex];
    if (day.intervals.length <= 1) return;
    updateDay(dayIndex, {
      ...day,
      intervals: day.intervals.filter((_, index) => index !== intervalIndex),
    });
  };

  const validateHolidays = (list: Holiday[]): string | null => {
    for (const holiday of list) {
      const error = validateHoliday(holiday);
      if (error) return `${holiday.description || formatDate(holiday.date)}: ${error}`;
    }
    return null;
  };

  const save = () => {
    const nextErrors: string[] = [];
    const weekError = validateWeek(week);
    if (weekError) nextErrors.push(weekError);
    const holidayError = validateHolidays(holidays);
    if (holidayError) nextErrors.push(holidayError);
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      notify("Revisa los horarios antes de guardar.", "error");
      return;
    }
    updateGymSettings({ week: cloneWeek(week), holidays: holidays.map((item) => ({ ...item })) });
    appendAudit("Horarios y calendario", "Actualización del horario semanal y las excepciones.", "Calendario");
    notify("Horarios y calendario guardados", "success");
  };

  const saveHoliday = () => {
    const error = validateHoliday(holidayDraft);
    if (error) {
      notify(error, "error");
      return;
    }
    if (editingHoliday) {
      setHolidays((current) =>
        current.map((item) => (item.id === editingHoliday ? { ...holidayDraft, id: editingHoliday } : item))
      );
      notify("Excepción actualizada", "success");
    } else {
      setHolidays((current) => [
        ...current,
        { ...holidayDraft, id: nextHolidayId(holidayDraft.date) },
      ].sort((a, b) => a.date.localeCompare(b.date)));
      notify("Excepción añadida", "success");
    }
    setEditingHoliday(null);
    setHolidayDraft(emptyHoliday(""));
  };

  const editHoliday = (holiday: Holiday) => {
    setEditingHoliday(holiday.id);
    setHolidayDraft({ ...holiday });
  };

  const removeHoliday = () => {
    if (!deleteId) return;
    setHolidays((current) => current.filter((holiday) => holiday.id !== deleteId));
    setDeleteId(null);
    notify("Excepción eliminada", "info");
  };

  const cells = (() => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstDay = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
    const totalDays = new Date(year, monthIndex + 1, 0).getDate();
    return Array.from({ length: 42 }, (_, index) => {
      const dayNumber = index - firstDay + 1;
      if (dayNumber < 1 || dayNumber > totalDays) return null;
      const iso = toIso(year, monthIndex, dayNumber);
      return { dayNumber, iso, holiday: holidays.find((holiday) => holiday.date === iso) };
    });
  })();

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Horario semanal"
          subtitle="Referencia general del gimnasio; no sustituye horarios de clases, deportes o instalaciones"
          action={<Badge variant={dirty ? "warning" : "neutral"} dot={dirty}>{dirty ? "Cambios sin guardar" : "Guardado"}</Badge>}
        />
        <CardBody className="space-y-2">
          {week.map((day, dayIndex) => (
            <div key={DAYS[dayIndex]} className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-24 text-sm font-bold text-stadio-black dark:text-white">{DAYS[dayIndex]}</span>
                <button
                  type="button"
                  onClick={() => updateDay(dayIndex, { ...day, closed: !day.closed })}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                    day.closed
                      ? "bg-stadio-red text-white"
                      : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-gray-200 dark:bg-white/10 dark:text-white/60"
                  }`}
                >
                  <Ban size={13} /> {day.closed ? "Cerrado" : "Abierto"}
                </button>
                {!day.closed && (
                  <Button variant="ghost" size="sm" onClick={() => addInterval(dayIndex)}>
                    <Plus size={13} /> Añadir intervalo
                  </Button>
                )}
              </div>
              {day.closed ? (
                <p className="mt-2 text-xs text-stadio-gray dark:text-white/40">Sin servicio durante todo el día.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {day.intervals.map((interval, intervalIndex) => (
                    <div key={`${DAYS[dayIndex]}-${intervalIndex}`} className="flex flex-wrap items-center gap-2">
                      <div className="w-28">
                        <Input
                          type="time"
                          value={interval.open}
                          onChange={(event) => updateInterval(dayIndex, intervalIndex, { open: event.target.value })}
                          aria-label={`Apertura ${DAYS[dayIndex]} intervalo ${intervalIndex + 1}`}
                        />
                      </div>
                      <span className="text-xs text-stadio-gray">a</span>
                      <div className="w-28">
                        <Input
                          type="time"
                          value={interval.close}
                          onChange={(event) => updateInterval(dayIndex, intervalIndex, { close: event.target.value })}
                          aria-label={`Cierre ${DAYS[dayIndex]} intervalo ${intervalIndex + 1}`}
                        />
                      </div>
                      {day.intervals.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeInterval(dayIndex, intervalIndex)}
                          className="rounded-lg p-1.5 text-stadio-gray hover:bg-stadio-gray-light hover:text-stadio-red dark:hover:bg-white/10"
                          aria-label={`Eliminar intervalo de ${DAYS[dayIndex]}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </CardBody>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.05fr]">
        <Card>
          <CardHeader title="Calendario de excepciones" subtitle="Festivos y días con horario especial" />
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="sm" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Mes anterior">
                <ChevronLeft size={16} />
              </Button>
              <p className="text-sm font-bold text-stadio-black dark:text-white">
                {MONTHS[month.getMonth()]} {month.getFullYear()}
              </p>
              <Button variant="ghost" size="sm" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Mes siguiente">
                <ChevronRight size={16} />
              </Button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-stadio-gray">
              {WEEKDAY_SHORT.map((weekday) => <span key={weekday}>{weekday}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell, index) =>
                cell ? (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => {
                      setHolidayDraft(emptyHoliday(cell.iso));
                      setEditingHoliday(null);
                      if (cell.holiday) editHoliday(cell.holiday);
                    }}
                    className={`relative aspect-square rounded-lg text-xs font-semibold transition-colors ${
                      cell.holiday
                        ? cell.holiday.closed
                          ? "bg-stadio-red text-white"
                          : "bg-stadio-blue-bg text-stadio-blue dark:bg-blue-950/50 dark:text-blue-300"
                        : "hover:bg-stadio-gray-light dark:hover:bg-white/10 text-stadio-gray-dark dark:text-white/70"
                    }`}
                    aria-label={`${cell.dayNumber} de ${MONTHS[month.getMonth()]}${cell.holiday ? `, ${cell.holiday.description}` : ""}`}
                  >
                    {cell.dayNumber}
                  </button>
                ) : (
                  <span key={`empty-${index}`} />
                )
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-[11px] text-stadio-gray">
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-stadio-red" /> Cerrado</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-stadio-blue" /> Horario especial</span>
            </div>
            <p className="text-xs text-stadio-gray dark:text-white/50">
              Selecciona un día para crear una excepción. Una excepción prevalece sobre el horario semanal.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={editingHoliday ? "Editar excepción" : "Añadir excepción"}
            subtitle="Festivos, cierres y horarios especiales"
            action={<CalendarDays size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Fecha">
                <Input
                  type="date"
                  value={holidayDraft.date}
                  onChange={(event) => setHolidayDraft({ ...holidayDraft, date: event.target.value })}
                />
              </Field>
              <Field label="Descripción">
                <Input
                  value={holidayDraft.description}
                  onChange={(event) => setHolidayDraft({ ...holidayDraft, description: event.target.value })}
                  placeholder="Ej. Navidad"
                />
              </Field>
              {!holidayDraft.closed && (
                <>
                  <Field label="Apertura">
                    <Input
                      type="time"
                      value={holidayDraft.open}
                      onChange={(event) => setHolidayDraft({ ...holidayDraft, open: event.target.value })}
                    />
                  </Field>
                  <Field label="Cierre">
                    <Input
                      type="time"
                      value={holidayDraft.close}
                      onChange={(event) => setHolidayDraft({ ...holidayDraft, close: event.target.value })}
                    />
                  </Field>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setHolidayDraft({ ...holidayDraft, closed: !holidayDraft.closed })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                holidayDraft.closed ? "bg-stadio-red text-white" : "bg-stadio-gray-light text-stadio-gray-dark dark:bg-white/10 dark:text-white/60"
              }`}
            >
              <Ban size={13} /> {holidayDraft.closed ? "Cerrado todo el día" : "Horario especial"}
            </button>
            <div className="flex flex-wrap justify-end gap-2">
              {editingHoliday && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditingHoliday(null);
                    setHolidayDraft(emptyHoliday(""));
                  }}
                >
                  Cancelar
                </Button>
              )}
              <Button variant="secondary" onClick={saveHoliday}>
                {editingHoliday ? "Guardar excepción" : <><Plus size={14} /> Añadir excepción</>}
              </Button>
            </div>

            <div className="space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
              {holidays.length === 0 ? (
                <p className="text-sm text-stadio-gray dark:text-white/50">No hay excepciones configuradas.</p>
              ) : (
                holidays.map((holiday) => (
                  <div key={holiday.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-100 p-2.5 dark:border-white/10">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-stadio-black dark:text-white">
                        {holiday.description || "Día especial"}
                      </p>
                      <p className="text-xs text-stadio-gray">{formatDate(holiday.date)}</p>
                    </div>
                    {holiday.closed ? (
                      <Badge variant="error" dot>Cerrado</Badge>
                    ) : (
                      <Badge variant="info">{holiday.open} - {holiday.close}</Badge>
                    )}
                    <button
                      type="button"
                      onClick={() => editHoliday(holiday)}
                      className="rounded-lg p-1.5 text-stadio-gray hover:bg-stadio-gray-light hover:text-stadio-red dark:hover:bg-white/10"
                      aria-label={`Editar ${holiday.description}`}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(holiday.id)}
                      className="rounded-lg p-1.5 text-stadio-gray hover:bg-stadio-gray-light hover:text-stadio-red dark:hover:bg-white/10"
                      aria-label={`Eliminar ${holiday.description}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {errors.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-stadio-red dark:border-red-900/50 dark:bg-red-950/30">
          {errors.map((error) => <p key={error}>{error}</p>)}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={save}><Save size={16} /> GUARDAR HORARIOS</Button>
      </div>

      <Confirmation
        open={deleteId !== null}
        title="Eliminar excepción"
        message="La excepción desaparecerá del calendario. El horario semanal no se modificará."
        confirmLabel="Eliminar"
        danger
        onConfirm={removeHoliday}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
