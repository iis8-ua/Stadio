import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Field, Input, Select, Textarea } from "../Input";
import { Modal } from "../Modal";
import { useToast } from "../../hooks/useToast";
import { classSessions, classTypes, resolveGymClasses } from "../../data/classes";
import { getShiftForDate } from "../../data/employees";
import { getAllScheduleEntries } from "../../features/schedule/trainerSchedule";
import { getAdminSportsSessions, useAdminSportsState } from "../../features/sports/adminSportsStore";
import {
  ADMIN_SCHEDULE_TYPE_LABEL,
  saveAdminScheduleActivity,
  useAdminScheduleActivities,
  type AdminScheduleActivity,
  type AdminScheduleType,
} from "../../features/schedule/adminScheduleStore";
import {
  ACTIVITY_TYPE_COLOR,
  ACTIVITY_TYPE_LABEL,
  addDays,
  buildUnifiedActivities,
  toDateKey,
  toWeekStart,
  type UnifiedScheduleActivity,
} from "../../features/schedule/adminScheduleData";
import type { Employee } from "../../types";

const DAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const DAY_LONG = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const HOURS = Array.from({ length: 16 }, (_, index) => 7 + index);
const ROW_HEIGHT = 44;

function minutes(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function topFor(time: string): number {
  return ((minutes(time) - 7 * 60) / 60) * ROW_HEIGHT;
}

function heightFor(start: string, end: string): number {
  return Math.max(22, ((minutes(end) - minutes(start)) / 60) * ROW_HEIGHT);
}

function fmt(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

function inVacation(employee: Employee, date: string): boolean {
  return employee.vacations.some((vacation) => date >= vacation.start && date <= vacation.end);
}

let sequence = 0;
function nextId(existing: AdminScheduleActivity[]): string {
  let id = "";
  do {
    sequence += 1;
    id = `employee-event-${sequence}`;
  } while (existing.some((activity) => activity.id === id));
  return id;
}

export function EmployeeScheduleCalendar({ employee }: { employee: Employee }) {
  const { notify } = useToast();
  useAdminSportsState();
  const adminActivities = useAdminScheduleActivities();
  const [weekStart, setWeekStart] = useState(() => toWeekStart(new Date()));
  const [editor, setEditor] = useState<AdminScheduleActivity | null>(null);
  const [detail, setDetail] = useState<UnifiedScheduleActivity | null>(null);
  const weekFrom = toDateKey(weekStart);
  const weekTo = toDateKey(addDays(weekStart, 6));
  const classes = resolveGymClasses(classTypes, classSessions);
  const sports = getAdminSportsSessions(weekFrom, weekTo);
  const personal = getAllScheduleEntries(employee.id);
  const activities = buildUnifiedActivities(classes, sports, personal, adminActivities)
    .filter((activity) => activity.employeeIds.includes(employee.id))
    .filter((activity) => activity.date >= weekFrom && activity.date <= weekTo);

  const openNew = (date = toDateKey(weekStart)) => {
    setEditor({
      id: nextId(adminActivities),
      title: "",
      type: "internal",
      employeeIds: [employee.id],
      date,
      start: "09:00",
      end: "10:00",
      location: "",
      description: "",
      observations: "",
      createdAt: new Date().toISOString(),
    });
  };

  const save = () => {
    if (!editor) return;
    if (!editor.title.trim()) {
      notify("El título es obligatorio.", "error");
      return;
    }
    if (minutes(editor.start) >= minutes(editor.end)) {
      notify("La hora de fin debe ser posterior a la de inicio.", "error");
      return;
    }
    if (inVacation(employee, editor.date)) {
      notify(`${employee.name} está de vacaciones el ${editor.date}.`, "error");
      return;
    }
    const overlap = activities.find(
      (activity) =>
        activity.date === editor.date &&
        activity.start < editor.end &&
        editor.start < activity.end &&
        !(activity.source === "schedule" && activity.sourceId === editor.id)
    );
    if (overlap) {
      notify(`Ya existe una actividad solapada: ${overlap.title} (${overlap.start}–${overlap.end}).`, "error");
      return;
    }
    const shift = getShiftForDate(employee, editor.date);
    saveAdminScheduleActivity({
      ...editor,
      title: editor.title.trim(),
      location: editor.location.trim(),
      description: editor.description.trim(),
      observations: editor.observations.trim(),
    });
    if (shift && (editor.start < shift.from || editor.end > shift.to)) {
      notify(`Actividad guardada fuera de la jornada habitual (${shift.from}–${shift.to}).`, "warning");
    } else {
      notify("Actividad asignada", "success");
    }
    setEditor(null);
  };

  return (
    <>
      <Card>
        <CardHeader
          title="CALENDARIO DEL EMPLEADO"
          subtitle={`${fmt(weekStart)} – ${fmt(addDays(weekStart, 6))} ${weekStart.getFullYear()}`}
          action={
            <div className="flex flex-wrap items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label="Semana anterior"><ChevronLeft size={16} /></Button>
              <Button variant="secondary" size="sm" onClick={() => setWeekStart(toWeekStart(new Date()))}>HOY</Button>
              <Button variant="ghost" size="sm" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label="Semana siguiente"><ChevronRight size={16} /></Button>
              <Button size="sm" onClick={() => openNew()}><Plus size={14} /> AÑADIR EVENTO</Button>
            </div>
          }
        />
        <CardBody className="space-y-2">
          <div className="flex flex-wrap gap-3 text-[11px] text-stadio-gray">
            <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-stadio-green-bg" /> Jornada</span>
            <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-stadio-red" /> Clase</span>
            <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-blue-600" /> Entrenamiento personal</span>
            <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-emerald-600" /> Deporte</span>
            <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded bg-purple-600" /> Reunión</span>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              <div className="flex border-b border-gray-100 dark:border-white/10">
                <div className="w-12 shrink-0" />
                {Array.from({ length: 7 }, (_, index) => {
                  const date = addDays(weekStart, index);
                  const iso = toDateKey(date);
                  const vacation = inVacation(employee, iso);
                  return (
                    <div key={iso} className={`flex-1 border-l border-gray-100 px-1 py-2 text-center dark:border-white/10 ${iso === toDateKey(new Date()) ? "bg-stadio-red/5" : ""}`}>
                      <p className={`text-xs font-bold ${iso === toDateKey(new Date()) ? "text-stadio-red" : "text-stadio-gray"}`}>{DAY_SHORT[index]} {date.getDate()} {MONTHS[date.getMonth()]}</p>
                      {vacation && <Badge variant="warning">Vacaciones</Badge>}
                    </div>
                  );
                })}
              </div>
              <div className="flex">
                <div className="w-12 shrink-0">
                  {HOURS.map((hour) => <div key={hour} style={{ height: ROW_HEIGHT }} className="relative"><span className="absolute -top-2 right-1 text-[10px] font-semibold text-stadio-gray">{String(hour).padStart(2, "0")}:00</span></div>)}
                </div>
                {Array.from({ length: 7 }, (_, index) => {
                  const date = addDays(weekStart, index);
                  const iso = toDateKey(date);
                  const shift = getShiftForDate(employee, iso);
                  const dayActivities = activities.filter((activity) => activity.date === iso);
                  return (
                    <div key={iso} className={`relative flex-1 border-l border-gray-100 dark:border-white/10 ${iso === toDateKey(new Date()) ? "bg-stadio-red/5" : ""}`}>
                      {HOURS.map((hour) => <div key={hour} style={{ height: ROW_HEIGHT }} className="border-b border-gray-100 dark:border-white/10" />)}
                      {shift && <div className="pointer-events-none absolute inset-x-0 border-x border-stadio-green/40 bg-stadio-green-bg/70 dark:bg-green-950/30" style={{ top: topFor(shift.from), height: heightFor(shift.from, shift.to) }}><span className="absolute left-1 top-0.5 text-[9px] font-bold text-stadio-green">{shift.from}–{shift.to}</span></div>}
                      {inVacation(employee, iso) && <div className="pointer-events-none absolute inset-0 bg-amber-100/40 dark:bg-amber-950/20" />}
                      {dayActivities.map((activity) => (
                        <button key={activity.id} type="button" onClick={() => setDetail(activity)} style={{ top: topFor(activity.start), height: heightFor(activity.start, activity.end) }} className={`absolute left-0.5 right-0.5 overflow-hidden rounded-md px-1.5 py-0.5 text-left shadow-sm ${ACTIVITY_TYPE_COLOR[activity.type]}`}>
                          <p className="text-[10px] font-extrabold leading-tight">{activity.start}–{activity.end}</p>
                          <p className="truncate text-[11px] font-bold leading-tight">{activity.title}</p>
                          {activity.location && <p className="truncate text-[10px] leading-tight opacity-80">{activity.location}</p>}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          {employee.schedule === "Flexible" && <p className="text-xs text-stadio-gray dark:text-white/40">Jornada flexible: no hay franja horaria fija configurada.</p>}
        </CardBody>
      </Card>

      <Modal open={editor !== null} onClose={() => setEditor(null)} title="Añadir evento" size="lg">
        {editor && (
          <div className="space-y-3">
            <p className="text-xs text-stadio-gray dark:text-white/50">Empleado: <span className="font-semibold text-stadio-black dark:text-white">{employee.name}</span></p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Título"><Input value={editor.title} onChange={(event) => setEditor({ ...editor, title: event.target.value })} /></Field>
              <Field label="Tipo"><Select value={editor.type} onChange={(event) => setEditor({ ...editor, type: event.target.value as AdminScheduleType })}>{(Object.keys(ADMIN_SCHEDULE_TYPE_LABEL) as AdminScheduleType[]).map((type) => <option key={type} value={type}>{ADMIN_SCHEDULE_TYPE_LABEL[type]}</option>)}</Select></Field>
              <Field label="Fecha"><Input type="date" value={editor.date} onChange={(event) => setEditor({ ...editor, date: event.target.value })} /></Field>
              <Field label="Ubicación"><Input value={editor.location} onChange={(event) => setEditor({ ...editor, location: event.target.value })} /></Field>
              <Field label="Inicio"><Input type="time" value={editor.start} onChange={(event) => setEditor({ ...editor, start: event.target.value })} /></Field>
              <Field label="Fin"><Input type="time" value={editor.end} onChange={(event) => setEditor({ ...editor, end: event.target.value })} /></Field>
            </div>
            <Field label="Descripción"><Textarea rows={2} value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} /></Field>
            <Field label="Observaciones"><Textarea rows={2} value={editor.observations} onChange={(event) => setEditor({ ...editor, observations: event.target.value })} /></Field>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setEditor(null)}>Cancelar</Button><Button onClick={save}>GUARDAR EVENTO</Button></div>
          </div>
        )}
      </Modal>

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.title ?? "Actividad"}>
        {detail && (
          <div className="space-y-3">
            <Badge variant="neutral">{ACTIVITY_TYPE_LABEL[detail.type]}</Badge>
            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{detail.description || "Sin descripción."}</p>
            <p className="text-xs text-stadio-gray">{detail.start}–{detail.end} · {detail.location || "Sin ubicación"} · {DAY_LONG[(new Date(`${detail.date}T12:00:00`).getDay() + 6) % 7]} {fmt(new Date(`${detail.date}T12:00:00`))}</p>
            {detail.source === "schedule" && <Button variant="secondary" size="sm" onClick={() => { setDetail(null); const source = adminActivities.find((activity) => activity.id === detail.sourceId); if (source) setEditor(source); }}>Editar evento</Button>}
          </div>
        )}
      </Modal>
    </>
  );
}
