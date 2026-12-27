import { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, Check, Clock, MapPin, UserCheck } from "lucide-react";
import { Button } from "../Button";
import { Field, Input, Select } from "../Input";
import { Modal } from "../Modal";
import { EquipmentMultiSelect } from "./EquipmentMultiSelect";
import { getClassInstructors } from "../../data/employees";
import { dayLetterFromDate } from "../../data/classes";
import { useEquipmentState } from "../../features/facilities/facilitiesStore";
import { addLocalDays, formatDateLong, parseLocalDateKey, toLocalDateKey } from "../../utils/date";
import type { ClassSession, ClassType } from "../../types";

const WEEK_DAYS = [
  { id: "L", label: "Lunes" },
  { id: "M", label: "Martes" },
  { id: "X", label: "Miércoles" },
  { id: "J", label: "Jueves" },
  { id: "V", label: "Viernes" },
  { id: "S", label: "Sábado" },
];

const ROOMS = ["Sala A", "Sala B", "Sala C", "Box", "Ring"];
const MAX_RANGE_DAYS = 366;

type CreationMode = "range" | "single";
type Step = 1 | 2 | 3;

interface ClassCreationDraft {
  typeId: string;
  mode: CreationMode;
  startDate: string;
  endDate: string;
  weekdays: string[];
  time: string;
  duration: string;
  trainer: string;
  room: string;
  capacity: string;
  materials: string[];
}

interface PreviewRow {
  date: string;
  sessionId: string;
  conflicts: string[];
}

interface ClassCreationWizardModalProps {
  types: ClassType[];
  sessions: ClassSession[];
  onClose: () => void;
  onCreate: (sessions: ClassSession[], type: ClassType) => void;
}

function instructorsForType(typeId: string): string[] {
  const instructors = getClassInstructors();
  const matching = instructors.filter((employee) => employee.classIds.includes(typeId));
  const pool = matching.length > 0 ? matching : instructors;
  return [...new Set(pool.map((employee) => employee.name.split(" ")[0]))];
}

function trainerEmployee(trainer: string) {
  return getClassInstructors().find(
    (employee) => employee.name === trainer || employee.name.split(" ")[0] === trainer
  );
}

function timeToMinutes(time: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function minutesToTime(total: number): string {
  const hours = Math.floor(total / 60) % 24;
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function durationToMinutes(duration: string): number | null {
  const value = Number.parseInt(duration, 10);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function datesForDraft(draft: ClassCreationDraft): string[] {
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

export function ClassCreationWizardModal({
  types,
  sessions,
  onClose,
  onCreate,
}: ClassCreationWizardModalProps) {
  const equipmentList = useEquipmentState();
  const activeTypes = types.filter((type) => type.active);
  const initialType = activeTypes[0] ?? types[0];
  const today = new Date();

  const initialTypeId = initialType?.id ?? "";
  const initialInstructor = instructorsForType(initialTypeId)[0] ?? "";
  const [step, setStep] = useState<Step>(1);
  const [error, setError] = useState("");
  const [excludedDates, setExcludedDates] = useState<string[]>([]);
  const [draft, setDraft] = useState<ClassCreationDraft>({
    typeId: initialTypeId,
    mode: "range",
    startDate: toLocalDateKey(today),
    endDate: toLocalDateKey(addLocalDays(today, 30)),
    weekdays: ["L"],
    time: "18:30",
    duration: initialType?.defaultDuration ?? "45 min",
    trainer: initialInstructor,
    room: "Sala A",
    capacity: String(initialType?.defaultCapacity ?? 20),
    materials: initialType?.materials ? [...initialType.materials] : [],
  });

  const selectedType = types.find((type) => type.id === draft.typeId);
  const instructorOptions = useMemo(() => {
    const options = instructorsForType(draft.typeId);
    if (draft.trainer && !options.includes(draft.trainer)) options.push(draft.trainer);
    return options;
  }, [draft.typeId, draft.trainer]);

  const roomOptions = useMemo(() => {
    const options = [...ROOMS];
    if (draft.room && !options.includes(draft.room)) options.push(draft.room);
    return options;
  }, [draft.room]);

  const materialOptions = useMemo(() => {
    const names = new Set<string>();
    equipmentList.forEach((item) => names.add(item.name));
    types.forEach((type) => (type.materials ?? []).forEach((material) => names.add(material)));
    draft.materials.forEach((material) => names.add(material));
    return [...names].sort((a, b) => a.localeCompare(b, "es"));
  }, [equipmentList, types, draft.materials]);

  const previewRows = useMemo<PreviewRow[]>(() => {
    const typeNames = new Map(types.map((type) => [type.id, type.name]));
    const dateList = datesForDraft(draft);
    const draftStart = timeToMinutes(draft.time);
    const draftDuration = durationToMinutes(draft.duration);
    const draftEnd = draftStart !== null && draftDuration !== null ? draftStart + draftDuration : null;
    const employee = trainerEmployee(draft.trainer);

    return dateList.map((date) => {
      const sessionId = `${draft.typeId}-${date}`;
      const conflicts: string[] = [];

      if (sessions.some((session) => session.id === sessionId)) {
        conflicts.push("Ya existe una sesión de este tipo en esta fecha.");
      }

      if (draftStart !== null && draftEnd !== null) {
        for (const existing of sessions) {
          if (existing.date !== date || existing.id === sessionId) continue;
          const existingStart = timeToMinutes(existing.time);
          const existingDuration = durationToMinutes(existing.duration);
          if (existingStart === null || existingDuration === null) continue;
          const existingEnd = existingStart + existingDuration;
          if (!(draftStart < existingEnd && existingStart < draftEnd)) continue;
          const existingName = typeNames.get(existing.classTypeId) ?? existing.classTypeId;
          if (existing.trainer === draft.trainer) {
            conflicts.push(
              `Instructor ocupado por ${existingName} (${existing.time}–${minutesToTime(existingEnd)}).`
            );
          }
          if (existing.room === draft.room) {
            conflicts.push(
              `Sala ${draft.room} ocupada por ${existingName} (${existing.time}–${minutesToTime(existingEnd)}).`
            );
          }
        }
      }

      if (
        employee &&
        (employee.vacations ?? []).some(
          (vacation) => vacation.start && vacation.end && date >= vacation.start && date <= vacation.end
        )
      ) {
        conflicts.push("El instructor está de vacaciones.");
      }

      return { date, sessionId, conflicts };
    });
  }, [draft, sessions, types]);

  const selectedRows = previewRows.filter(
    (row) => row.conflicts.length === 0 && !excludedDates.includes(row.date)
  );

  const patchDraft = (patch: Partial<ClassCreationDraft>, resetExceptions = false) => {
    setDraft((current) => ({ ...current, ...patch }));
    if (resetExceptions) setExcludedDates([]);
    setError("");
  };

  const changeType = (typeId: string) => {
    const type = types.find((item) => item.id === typeId);
    if (!type) return;
    const nextInstructors = instructorsForType(typeId);
    patchDraft(
      {
        typeId,
        duration: type.defaultDuration ?? "45 min",
        capacity: String(type.defaultCapacity ?? 20),
        materials: type.materials ? [...type.materials] : [],
        trainer: nextInstructors[0] ?? "",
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
    if (!selectedType) {
      setError("Selecciona un tipo de clase.");
      return false;
    }
    if (!selectedType.active) {
      setError("El tipo de clase seleccionado está inactivo.");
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
    if (timeToMinutes(draft.time) === null) {
      setError("Indica una hora válida.");
      return false;
    }
    if (durationToMinutes(draft.duration) === null) {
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
    if (!draft.trainer) {
      setError("Selecciona un instructor.");
      return false;
    }
    if (!draft.room) {
      setError("Selecciona una sala.");
      return false;
    }
    const capacity = Number(draft.capacity);
    if (!Number.isInteger(capacity) || capacity <= 0) {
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
    if (!selectedType) return;
    if (selectedRows.length === 0) {
      setError("Selecciona al menos una sesión sin conflictos para crear.");
      return;
    }
    const capacity = Number(draft.capacity);
    const seriesId = `class-series-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const newSessions: ClassSession[] = selectedRows.map((row) => ({
      id: row.sessionId,
      classTypeId: selectedType.id,
      date: row.date,
      time: draft.time,
      duration: draft.duration,
      trainer: draft.trainer,
      room: draft.room,
      capacity,
      materials: [...draft.materials],
      booked: 0,
      seriesId,
    }));
    onCreate(newSessions, selectedType);
  };

  return (
    <Modal open onClose={onClose} title="Crear clase" size="xl">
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
            <Field label="Tipo de clase">
              <Select value={draft.typeId} onChange={(event) => changeType(event.target.value)}>
                {types.map((type) => (
                  <option key={type.id} value={type.id} disabled={!type.active}>
                    {type.name}{!type.active ? " (inactivo)" : ""}
                  </option>
                ))}
              </Select>
            </Field>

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
                  value={draft.time}
                  onChange={(event) => patchDraft({ time: event.target.value })}
                />
              </Field>
              <Field label="Duración (min)">
                <Input
                  type="number"
                  min={1}
                  value={draft.duration.replace(/\D/g, "")}
                  onChange={(event) =>
                    patchDraft({ duration: event.target.value ? `${event.target.value} min` : "" })
                  }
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
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Instructor">
                <Select
                  value={draft.trainer}
                  onChange={(event) => patchDraft({ trainer: event.target.value })}
                >
                  {instructorOptions.length === 0 && <option value="">Sin instructores disponibles</option>}
                  {instructorOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Sala">
                <Select
                  value={draft.room}
                  onChange={(event) => patchDraft({ room: event.target.value })}
                >
                  {roomOptions.map((room) => (
                    <option key={room} value={room}>{room}</option>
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
                  <Clock size={13} /> {draft.duration || "Sin duración"} · {draft.time || "Sin hora"}
                </p>
                <p className="mt-1 flex items-center gap-1.5">
                  <UserCheck size={13} /> {selectedType?.name ?? "Sin tipo"}
                </p>
              </div>
            </div>
            <Field label="Material / Equipamiento">
              <EquipmentMultiSelect
                options={materialOptions}
                value={draft.materials}
                onChange={(materials) => patchDraft({ materials })}
                emptyMessage="No hay materiales disponibles."
              />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <SummaryTile icon={CalendarDays} label="Tipo" value={selectedType?.name ?? "—"} />
              <SummaryTile icon={Clock} label="Horario" value={`${draft.time} · ${draft.duration}`} />
              <SummaryTile icon={UserCheck} label="Instructor" value={draft.trainer || "—"} />
              <SummaryTile icon={MapPin} label="Sala" value={draft.room || "—"} />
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
                    <span className="inline-flex items-center gap-1 font-semibold text-stadio-amber">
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
                                {draft.time} · {draft.room} · {draft.trainer}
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
