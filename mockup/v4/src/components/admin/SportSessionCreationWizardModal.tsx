import { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Check, Clock, MapPin, UserCheck } from "lucide-react";
import { Button } from "../Button";
import { Field, Input, Select } from "../Input";
import { Modal } from "../Modal";
import { findEmployeeById, getShiftForDate, getSportsMonitors } from "../../data/employees";
import { getFacilityDefinition } from "../../features/facilities/facilityConfig";
import {
  getAdminActivities,
  getAdminSportsSessions,
  useAdminSportsState,
  type AdminSportActivity,
  type SportSessionInput,
} from "../../features/sports/adminSportsStore";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { dayLetterFromDate } from "../../data/classes";
import { addLocalDays, formatDateLong, parseLocalDateKey, toLocalDateKey } from "../../utils/date";
import type { FacilityReservation, SportSession, SportType } from "../../types";

const WEEK_DAYS = [
  { id: "L", label: "Lunes" },
  { id: "M", label: "Martes" },
  { id: "X", label: "Miércoles" },
  { id: "J", label: "Jueves" },
  { id: "V", label: "Viernes" },
  { id: "S", label: "Sábado" },
];
const MAX_RANGE_DAYS = 366;

type CreationMode = "range" | "single";
type Step = 1 | 2 | 3;

interface SportCreationDraft {
  activityId: string;
  sport: SportType;
  category: string;
  level: string;
  mode: CreationMode;
  startDate: string;
  endDate: string;
  weekdays: string[];
  start: string;
  duration: string;
  capacity: string;
  monitorId: string;
  court: string;
}

interface PreviewRow {
  date: string;
  conflicts: string[];
}

interface SportSessionCreationWizardModalProps {
  activities: AdminSportActivity[];
  facilityReservations: FacilityReservation[];
  onClose: () => void;
  onCreate: (inputs: SportSessionInput[]) => void;
}

function timeToMinutes(time: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function addMinutes(time: string, minutes: number): string {
  const start = timeToMinutes(time);
  if (start === null) return time;
  const total = start + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function timeRangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  const fromA = timeToMinutes(aStart);
  const toA = timeToMinutes(aEnd);
  const fromB = timeToMinutes(bStart);
  const toB = timeToMinutes(bEnd);
  if (fromA === null || toA === null || fromB === null || toB === null) return false;
  return fromA < toB && fromB < toA;
}

function datesForDraft(draft: SportCreationDraft): string[] {
  if (!draft.startDate) return [];
  if (draft.mode === "single") return [draft.startDate];
  if (!draft.endDate || draft.endDate < draft.startDate) return [];
  const start = parseLocalDateKey(draft.startDate);
  const end = parseLocalDateKey(draft.endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return [];
  const dates: string[] = [];
  let cursor = start;
  let scanned = 0;
  while (cursor.getTime() <= end.getTime() && scanned < MAX_RANGE_DAYS) {
    const key = toLocalDateKey(cursor);
    if (draft.weekdays.includes(dayLetterFromDate(key))) dates.push(key);
    cursor = addLocalDays(cursor, 1);
    scanned += 1;
  }
  return dates;
}

function activityLabel(session: SportSession, activities: AdminSportActivity[]): string {
  const activity = activities.find((item) => item.id === session.templateId);
  if (activity) return activity.name;
  return `${SPORT_INFO[session.sport].name} · ${session.category} · ${session.level}`;
}

export function SportSessionCreationWizardModal({
  activities,
  facilityReservations,
  onClose,
  onCreate,
}: SportSessionCreationWizardModalProps) {
  const sportsState = useAdminSportsState();
  const allActivities = useMemo(() => getAdminActivities(sportsState), [sportsState]);
  const activeActivities = allActivities.filter((activity) => activity.active);
  const initialActivity = activeActivities[0] ?? activities[0];
  const today = new Date();

  const initialMonitor = initialActivity ? getSportsMonitors(initialActivity.sport)[0]?.id ?? "" : "";
  const initialCourt = initialActivity
    ? getFacilityDefinition(initialActivity.sport).resources[0]?.name ?? "Por asignar"
    : "Por asignar";

  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState("");
  const [excludedDates, setExcludedDates] = useState<string[]>([]);
  const [draft, setDraft] = useState<SportCreationDraft>({
    activityId: initialActivity?.id ?? "",
    sport: initialActivity?.sport ?? "padel",
    category: initialActivity?.category ?? "Femenino",
    level: initialActivity?.level ?? "Inicio",
    mode: "range",
    startDate: toLocalDateKey(today),
    endDate: toLocalDateKey(addLocalDays(today, 30)),
    weekdays: ["L"],
    start: "09:00",
    duration: String(initialActivity?.durationMinutes ?? 60),
    capacity: String(initialActivity?.capacity ?? 4),
    monitorId: initialMonitor,
    court: initialCourt,
  });

  const selectedActivity = allActivities.find((activity) => activity.id === draft.activityId);
  const availableMonitors = getSportsMonitors(draft.sport);
  const availableCourts = getFacilityDefinition(draft.sport).resources;
  const monitorOptions: { id: string; name: string }[] = availableMonitors.map(
    (monitor) => ({ id: monitor.id, name: monitor.name })
  );
  if (draft.monitorId && !monitorOptions.some((monitor) => monitor.id === draft.monitorId)) {
    const current = findEmployeeById(draft.monitorId);
    if (current) monitorOptions.push({ id: current.id, name: current.name });
  }
  const courtOptions = availableCourts.map((resource) => resource.name);
  if (draft.court && !courtOptions.includes(draft.court)) courtOptions.push(draft.court);

  const existingSessions = useMemo(() => {
    if (!draft.startDate) return [];
    const from = draft.startDate;
    const to = draft.mode === "single" ? draft.startDate : draft.endDate;
    if (!to || to < from) return [];
    return getAdminSportsSessions(from, to, sportsState);
  }, [draft.startDate, draft.endDate, draft.mode, sportsState]);

  const previewRows = useMemo<PreviewRow[]>(() => {
    const duration = Number(draft.duration);
    const end = addMinutes(draft.start, Number.isFinite(duration) && duration > 0 ? duration : 0);
    return datesForDraft(draft).map((date) => {
      const conflicts: string[] = [];
      const duplicate = existingSessions.some(
        (session) =>
          !session.cancelled &&
          session.date === date &&
          session.sport === draft.sport &&
          session.category === draft.category &&
          session.level === draft.level &&
          session.start === draft.start
      );
      if (duplicate) {
        conflicts.push("Ya existe una sesión de esta actividad en esa fecha y hora.");
      }

      for (const existing of existingSessions) {
        if (existing.cancelled || existing.date !== date) continue;
        if (!timeRangesOverlap(draft.start, end, existing.start, existing.end)) continue;
        if (draft.monitorId && existing.monitorId === draft.monitorId) {
          conflicts.push(`Monitor ocupado por ${activityLabel(existing, allActivities)}.`);
        }
        if (existing.court === draft.court) {
          conflicts.push(
            `Instalación ${draft.court} ocupada por ${activityLabel(existing, allActivities)}.`
          );
        }
      }

      if (draft.court) {
        const facilityConflict = facilityReservations.some(
          (reservation) =>
            reservation.status !== "cancelled" &&
            reservation.date === date &&
            reservation.resourceName === draft.court &&
            timeRangesOverlap(draft.start, end, reservation.start, reservation.end)
        );
        if (facilityConflict) {
          conflicts.push("La instalación tiene una reserva de uso libre en ese horario.");
        }
      }

      if (draft.monitorId) {
        const monitor = findEmployeeById(draft.monitorId);
        if (monitor) {
          const onVacation = (monitor.vacations ?? []).some(
            (vacation) =>
              vacation.start && vacation.end && date >= vacation.start && date <= vacation.end
          );
          if (onVacation) conflicts.push("El monitor está de vacaciones.");
          const shift = getShiftForDate(monitor, date);
          if (shift && (draft.start < shift.from || end > shift.to)) {
            conflicts.push(`El monitor solo está disponible de ${shift.from} a ${shift.to}.`);
          }
        }
      }

      return { date, conflicts: [...new Set(conflicts)] };
    });
  }, [
    draft,
    existingSessions,
    facilityReservations,
    allActivities,
  ]);

  const selectedRows = previewRows.filter(
    (row) => row.conflicts.length === 0 && !excludedDates.includes(row.date)
  );

  const patchDraft = (patch: Partial<SportCreationDraft>, resetExceptions = false) => {
    setDraft((current) => ({ ...current, ...patch }));
    if (resetExceptions) setExcludedDates([]);
    setError("");
  };

  const applyActivity = (activityId: string) => {
    const next = allActivities.find((activity) => activity.id === activityId);
    if (!next) return;
    patchDraft(
      {
        activityId,
        sport: next.sport,
        category: next.category,
        level: next.level,
        duration: String(next.durationMinutes),
        capacity: String(next.capacity ?? 0),
        monitorId: getSportsMonitors(next.sport)[0]?.id ?? "",
        court: getFacilityDefinition(next.sport).resources[0]?.name ?? "Por asignar",
      },
      true
    );
  };

  const toggleWeekday = (weekday: string) => {
    patchDraft(
      {
        weekdays: draft.weekdays.includes(weekday)
          ? draft.weekdays.filter((item) => item !== weekday)
          : [...draft.weekdays, weekday],
      },
      true
    );
  };

  const validateStep1 = (): boolean => {
    if (!selectedActivity || !selectedActivity.active) {
      setError("Selecciona una actividad activa.");
      return false;
    }
    if (!draft.startDate) {
      setError("Indica una fecha de inicio.");
      return false;
    }
    if (draft.mode === "range") {
      if (!draft.endDate) {
        setError("Indica una fecha de fin.");
        return false;
      }
      if (draft.endDate < draft.startDate) {
        setError("La fecha de fin no puede ser anterior a la de inicio.");
        return false;
      }
      const start = parseLocalDateKey(draft.startDate);
      const end = parseLocalDateKey(draft.endDate);
      const rangeDays = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
      if (rangeDays > MAX_RANGE_DAYS) {
        setError(`El rango no puede superar ${MAX_RANGE_DAYS} días.`);
        return false;
      }
      if (draft.weekdays.length === 0) {
        setError("Selecciona al menos un día de la semana.");
        return false;
      }
    }
    if (timeToMinutes(draft.start) === null) {
      setError("Indica una hora válida.");
      return false;
    }
    const duration = Number(draft.duration);
    if (!Number.isFinite(duration) || duration <= 0) {
      setError("Indica una duración válida.");
      return false;
    }
    if (datesForDraft(draft).length === 0) {
      setError("No hay fechas que coincidan con los días seleccionados.");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!draft.court || !availableCourts.some((resource) => resource.name === draft.court)) {
      setError("Selecciona una instalación compatible con el deporte.");
      return false;
    }
    if (draft.monitorId && !availableMonitors.some((monitor) => monitor.id === draft.monitorId)) {
      setError("El monitor seleccionado no puede impartir este deporte.");
      return false;
    }
    const capacity = Number(draft.capacity);
    if (!Number.isFinite(capacity) || !Number.isInteger(capacity) || capacity <= 0) {
      setError("Indica una capacidad válida.");
      return false;
    }
    return true;
  };

  const next = () => {
    setError("");
    if (step === 1 && validateStep1()) setStep(2);
    if (step === 2 && validateStep2()) setStep(3);
  };

  const back = () => {
    setError("");
    setStep((current) => (current > 1 ? ((current - 1) as Step) : current));
  };

  const create = () => {
    if (selectedRows.length === 0) {
      setError("Selecciona al menos una sesión sin conflictos para crear.");
      return;
    }
    const duration = Number(draft.duration);
    const capacity = Number(draft.capacity);
    const end = addMinutes(draft.start, duration);
    const seriesId = `sport-series-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    onCreate(
      selectedRows.map((row) => ({
        sport: draft.sport,
        category: draft.category,
        level: draft.level,
        date: row.date,
        start: draft.start,
        end,
        durationMinutes: duration,
        monitorId: draft.monitorId || undefined,
        court: draft.court,
        capacity,
        seriesId,
      }))
    );
  };

  return (
    <Modal open onClose={onClose} title="Crear sesión deportiva" size="xl">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          {[
            { number: 1 as Step, label: "Cuándo" },
            { number: 2 as Step, label: "Dónde y quién" },
            { number: 3 as Step, label: "Revisión" },
          ].map((item) => (
            <div
              key={item.number}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                step === item.number
                  ? "bg-stadio-red text-white"
                  : step > item.number
                    ? "bg-stadio-green-bg text-stadio-green"
                    : "bg-stadio-gray-light text-stadio-gray dark:bg-white/5 dark:text-white/40"
              }`}
            >
              <span className="grid h-4 w-4 place-items-center rounded-full bg-black/10 text-[10px]">
                {step > item.number ? <Check size={10} /> : item.number}
              </span>
              {item.label}
            </div>
          ))}
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" /> {error}
          </p>
        )}

        {step === 1 && (
          <div className="space-y-3">
            <Field label="Actividad">
              <Select
                value={draft.activityId}
                onChange={(event) => applyActivity(event.target.value)}
              >
                {allActivities.map((activity) => (
                  <option key={activity.id} value={activity.id} disabled={!activity.active}>
                    {activity.name} · {SPORT_INFO[activity.sport].name} · {activity.category} · {activity.level}
                    {!activity.active ? " (inactiva)" : ""}
                  </option>
                ))}
              </Select>
            </Field>

            <div className="flex flex-wrap gap-1.5">
              {selectedActivity && (
                <>
                  <span className="rounded-full bg-stadio-gray-light px-2.5 py-1 text-[11px] font-bold text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
                    {SPORT_INFO[selectedActivity.sport].name}
                  </span>
                  <span className="rounded-full bg-stadio-gray-light px-2.5 py-1 text-[11px] font-bold text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
                    {selectedActivity.category}
                  </span>
                  <span className="rounded-full bg-stadio-gray-light px-2.5 py-1 text-[11px] font-bold text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
                    {selectedActivity.level}
                  </span>
                </>
              )}
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                Programación
              </span>
              <div className="flex w-fit items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
                {([
                  ["range", "Repetir por días"],
                  ["single", "Solo una fecha"],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => patchDraft({ mode: value }, true)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      draft.mode === value
                        ? "bg-stadio-red text-white"
                        : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={draft.mode === "single" ? "Fecha" : "Fecha de inicio"}>
                <Input
                  type="date"
                  value={draft.startDate}
                  onChange={(event) => patchDraft({ startDate: event.target.value }, true)}
                />
              </Field>
              {draft.mode === "range" && (
                <Field label="Fecha de fin">
                  <Input
                    type="date"
                    value={draft.endDate}
                    min={draft.startDate}
                    onChange={(event) => patchDraft({ endDate: event.target.value }, true)}
                  />
                </Field>
              )}
            </div>

            {draft.mode === "range" && (
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                  Días de la semana
                </span>
                <div className="flex flex-wrap gap-2">
                  {WEEK_DAYS.map((day) => {
                    const active = draft.weekdays.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleWeekday(day.id)}
                        title={day.label}
                        aria-pressed={active}
                        className={`grid h-10 w-10 place-items-center rounded-lg border font-bold transition-colors ${
                          active
                            ? "border-stadio-red bg-stadio-red text-white"
                            : "border-gray-200 text-stadio-black hover:border-stadio-red/50 dark:border-white/15 dark:text-white"
                        }`}
                      >
                        {day.id}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Hora de inicio">
                <Input
                  type="time"
                  value={draft.start}
                  onChange={(event) => patchDraft({ start: event.target.value })}
                />
              </Field>
              <Field label="Duración (min)">
                <Input
                  type="number"
                  min={1}
                  value={draft.duration}
                  onChange={(event) => patchDraft({ duration: event.target.value })}
                />
              </Field>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/50">
              <CalendarDays size={14} />
              {previewRows.length === 0
                ? "No hay fechas con la programación actual."
                : `${previewRows.length} ${previewRows.length === 1 ? "sesión se generará" : "sesiones se generarán"} con esta programación.`}
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Monitor">
              <Select
                value={draft.monitorId}
                onChange={(event) => patchDraft({ monitorId: event.target.value })}
              >
                <option value="">Sin monitor</option>
                {monitorOptions.map((monitor) => (
                  <option key={monitor.id} value={monitor.id}>{monitor.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Instalación">
              <Select
                value={draft.court}
                onChange={(event) => patchDraft({ court: event.target.value })}
              >
                {courtOptions.map((court) => (
                  <option key={court} value={court}>{court}</option>
                ))}
              </Select>
            </Field>
            <Field label="Capacidad">
              <Input
                type="number"
                min={1}
                value={draft.capacity}
                onChange={(event) => patchDraft({ capacity: event.target.value })}
              />
            </Field>
            <div className="rounded-xl bg-stadio-gray-light/60 px-3 py-2.5 text-xs text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
              <p className="flex items-center gap-1.5">
                <Clock size={13} /> {draft.start}–{addMinutes(draft.start, Number(draft.duration) || 0)} · {draft.duration} min
              </p>
              <p className="mt-1 flex items-center gap-1.5">
                <UserCheck size={13} /> {draft.monitorId ? findEmployeeById(draft.monitorId)?.name ?? "Monitor" : "Sin monitor"}
              </p>
              <p className="mt-1 flex items-center gap-1.5">
                <MapPin size={13} /> {draft.court}
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <SummaryTile icon={CalendarDays} label="Actividad" value={selectedActivity?.name ?? "—"} />
              <SummaryTile icon={Clock} label="Horario" value={`${draft.start} · ${draft.duration} min`} />
              <SummaryTile icon={UserCheck} label="Monitor" value={draft.monitorId ? findEmployeeById(draft.monitorId)?.name ?? "—" : "Sin monitor"} />
              <SummaryTile icon={MapPin} label="Instalación" value={draft.court} />
            </div>

            {previewRows.length === 0 ? (
              <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
                No hay sesiones que generar con esta programación.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stadio-gray dark:text-white/50">
                  <span>
                    {selectedRows.length} de {previewRows.length} sesiones seleccionadas
                  </span>
                  {previewRows.some((row) => row.conflicts.length > 0) && (
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <AlertTriangle size={13} /> Hay fechas con conflictos
                    </span>
                  )}
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                  {previewRows.map((row) => {
                    const blocked = row.conflicts.length > 0;
                    const checked = !blocked && !excludedDates.includes(row.date);
                    return (
                      <div
                        key={row.date}
                        className={`rounded-xl border p-3 ${
                          blocked
                            ? "border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20"
                            : "border-gray-100 dark:border-white/10"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={blocked}
                            onChange={() =>
                              setExcludedDates((current) =>
                                current.includes(row.date)
                                  ? current.filter((date) => date !== row.date)
                                  : [...current, row.date]
                              )
                            }
                            className="mt-1 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-stadio-black dark:text-white">
                              {formatDateLong(row.date)}
                            </p>
                            {row.conflicts.length > 0 ? (
                              <ul className="mt-1 space-y-0.5 text-xs text-amber-700 dark:text-amber-300">
                                {row.conflicts.map((conflict) => (
                                  <li key={conflict}>• {conflict}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="mt-0.5 text-xs text-stadio-gray">
                                {draft.start}–{addMinutes(draft.start, Number(draft.duration) || 0)} · {draft.court}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 dark:border-white/10">
          <Button variant="ghost" onClick={step === 1 ? onClose : back}>
            {step === 1 ? "Cancelar" : "Atrás"}
          </Button>
          {step < 3 ? (
            <Button onClick={next}>Siguiente</Button>
          ) : (
            <Button onClick={create} disabled={selectedRows.length === 0}>
              {selectedRows.length === 0
                ? "Crear sesiones"
                : `Crear ${selectedRows.length} ${selectedRows.length === 1 ? "sesión" : "sesiones"}`}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
      <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-stadio-gray">
        <Icon size={12} /> {label}
      </p>
      <p className="mt-1 truncate text-sm font-extrabold text-stadio-black dark:text-white">{value}</p>
    </div>
  );
}
