import { useMemo, useState } from "react";
import { Plus, Pencil, CalendarDays, Ticket, BookOpen } from "lucide-react";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Confirmation } from "../../components/Confirmation";
import { Field, Input, Select, Textarea } from "../../components/Input";
import { ClassesCalendar } from "../../components/ClassesCalendar";
import { ClassReservationsPanel } from "../../components/admin/ClassReservationsPanel";
import { ClassTypesPanel } from "../../components/admin/ClassTypesPanel";
import { EquipmentMultiSelect } from "../../components/admin/EquipmentMultiSelect";
import {
  classTypes,
  classSessions,
  resolveGymClasses,
  generateSessions,
  fmtShortDate,
} from "../../data/classes";
import { useAdminBookings } from "../../data/adminBookings";
import { getOccupancyByClass } from "../../features/classes/classReservations";
import { useEquipmentState } from "../../features/facilities/facilitiesStore";
import type { ClassType, ClassSession, GymClass } from "../../types";
import { useToast } from "../../hooks/useToast";
import { appendAudit } from "../../features/settings/auditLog";

const weekDays = ["L", "M", "X", "J", "V", "S"];

const times = ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"];

const durations = ["30 min", "45 min", "50 min", "60 min"];

const trainers = ["Carlos", "Diego", "Marta", "Sara"];

const rooms = ["Sala A", "Sala B", "Sala C", "Box", "Ring"];

const makeId = (n: string) => n.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "");

export function AdminClasses() {
  const { notify } = useToast();
  const [types, setTypes] = useState<ClassType[]>(classTypes);
  const [sessions, setSessions] = useState<ClassSession[]>(classSessions);
  const [view, setView] = useState<"calendar" | "reservations" | "types">("calendar");
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const bookings = useAdminBookings();
  const equipmentList = useEquipmentState();
  const [editing, setEditing] = useState<{ type: ClassType; session: ClassSession | null } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GymClass | null>(null);
  const [typeToggleTarget, setTypeToggleTarget] = useState<ClassType | null>(null);
  const [typeDraft, setTypeDraft] = useState<ClassType | null>(null);
  const [typeCreateOpen, setTypeCreateOpen] = useState(false);

  const [selectedTypeId, setSelectedTypeId] = useState("");
  const [days, setDays] = useState<string[]>(["L"]);
  const [time, setTime] = useState("18:30");
  const [duration, setDuration] = useState("45 min");
  const [trainer, setTrainer] = useState("Carlos");
  const [room, setRoom] = useState("Sala A");
  const [capacity, setCapacity] = useState("20");
  const [materials, setMaterials] = useState<string[]>([]);

  const closeModal = () => {
    setCreateOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    const type = types.find((item) => item.active) ?? types[0];
    if (!type) {
      notify("Crea primero un tipo de clase activo", "warning");
      return;
    }
    setSelectedTypeId(type.id);
    setDays(["L"]);
    setTime("18:30");
    setDuration(type.defaultDuration ?? "45 min");
    setTrainer("Carlos");
    setRoom("Sala A");
    setCapacity(String(type.defaultCapacity ?? 20));
    setMaterials(type.materials ?? []);
    setEditing(null);
    setCreateOpen(true);
  };

  const applyClassType = (typeId: string) => {
    setSelectedTypeId(typeId);
    const type = types.find((item) => item.id === typeId);
    if (!type) return;
    setDuration(type.defaultDuration ?? "45 min");
    setCapacity(String(type.defaultCapacity ?? 20));
    setMaterials((type.materials ?? []).filter((name) => equipmentList.some((item) => item.name === name)));
  };

  const startEdit = (c: GymClass) => {
    const session = sessions.find((s) => s.id === c.id);
    const type = types.find((t) => t.id === (session?.classTypeId ?? c.id));
    if (!type) return;
    setEditing({ type, session: session ?? null });
    setSelectedTypeId(type.id);
    setTime(session ? session.time : "18:30");
    setDuration(session ? session.duration : "45 min");
    setTrainer(session ? session.trainer : "Carlos");
    setRoom(session ? session.room : "Sala A");
    setCapacity(String(session ? session.capacity : 20));
    setMaterials(session?.materials ?? []);
    setDays([]);
    setCreateOpen(false);
  };

  const toggleDay = (d: string) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const saveClass = () => {
    const capacityNumber = Number(capacity);
    const durationNumber = Number.parseInt(duration, 10);
    if (!Number.isFinite(durationNumber) || durationNumber <= 0) {
      notify("Indica una duración válida", "warning");
      return;
    }
    if (!Number.isFinite(capacityNumber) || capacityNumber <= 0) {
      notify("Indica una capacidad válida", "warning");
      return;
    }
    const type = types.find((item) => item.id === selectedTypeId);
    if (!type) {
      notify("Selecciona un tipo de clase", "warning");
      return;
    }

    if (editing) {
      if (editing.session) {
        const occupied = getOccupancyByClass(bookings).get(editing.session.id) ?? 0;
        if (capacityNumber < occupied) {
          notify("La capacidad no puede ser inferior a las reservas activas", "warning");
          return;
        }
        setSessions((prev) =>
          prev.map((sc) =>
            sc.id === editing.session!.id
              ? { ...sc, time, duration, trainer, room, capacity: capacityNumber, materials }
              : sc
          )
        );
      }
      setEditing(null);
      appendAudit("Clases", `Actualización de la sesión de ${type.name}.`, type.name);
      notify("Clase actualizada");
    } else {
      if (!type.active) {
        notify("El tipo de clase seleccionado está inactivo", "warning");
        return;
      }
      if (days.length === 0) {
        notify("Selecciona al menos un día para generar sesiones", "warning");
        return;
      }
      const now = new Date();
      setSessions((s) => [
        ...s,
        ...generateSessions(
          type.id,
          days,
          [{ year: now.getFullYear(), month: now.getMonth() }],
          { time, duration, trainer, room, capacity: capacityNumber, materials },
          0
        ),
      ]);
      appendAudit("Clases", `Creación de sesiones de ${type.name}.`, type.name);
      notify("Clase creada");
    }
    closeModal();
  };

  const openTypeCreate = () => {
    setTypeDraft({
      id: "",
      name: "",
      description: "",
      category: "",
      level: "",
      defaultDuration: "45 min",
      defaultCapacity: 20,
      materials: [],
      active: true,
    });
    setTypeCreateOpen(true);
  };

  const openTypeEdit = (type: ClassType) => {
    setTypeDraft({
      ...type,
      materials: (type.materials ?? []).filter((name) =>
        equipmentList.some((item) => item.name === name)
      ),
    });
    setTypeCreateOpen(false);
  };

  const saveType = () => {
    if (!typeDraft) return;
    if (!typeDraft.name.trim()) {
      notify("Indica un nombre para el tipo de clase", "warning");
      return;
    }
    const duration = Number.parseInt(typeDraft.defaultDuration ?? "", 10);
    const capacity = Number(typeDraft.defaultCapacity ?? 0);
    if (!Number.isFinite(duration) || duration <= 0) {
      notify("La duración debe ser válida", "warning");
      return;
    }
    if (!Number.isFinite(capacity) || capacity <= 0) {
      notify("La capacidad debe ser un número positivo", "warning");
      return;
    }
    const name = typeDraft.name.trim();
    const duplicate = types.some(
      (type) => type.id !== typeDraft.id && type.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      notify("Ya existe un tipo de clase con ese nombre", "warning");
      return;
    }
    const id = typeDraft.id || makeId(name);
    const next: ClassType = {
      ...typeDraft,
      id,
      name,
      defaultDuration: `${duration} min`,
      defaultCapacity: capacity,
      materials: (typeDraft.materials ?? []).filter((name) =>
        equipmentList.some((item) => item.name === name)
      ),
    };
    setTypes((current) =>
      current.some((type) => type.id === id)
        ? current.map((type) => (type.id === id ? next : type))
        : [...current, next]
    );
    appendAudit("Clases", typeDraft.id ? `Actualización del tipo de clase ${name}.` : `Alta del tipo de clase ${name}.`, name);
    setTypeDraft(null);
    setTypeCreateOpen(false);
    notify(typeDraft.id ? "Tipo de clase actualizado" : "Tipo de clase creado", "success");
  };

  const toggleType = (type: ClassType) => {
    if (!type.active) {
      setTypes((current) => current.map((item) => item.id === type.id ? { ...item, active: true } : item));
      notify("Tipo de clase activado", "success");
      return;
    }
    const futureSessions = sessions.filter(
      (session) => session.classTypeId === type.id && session.date >= new Date().toISOString().slice(0, 10)
    ).length;
    if (futureSessions > 0) {
      setTypeToggleTarget(type);
      return;
    }
    setTypes((current) => current.map((item) => item.id === type.id ? { ...item, active: false } : item));
    notify("Tipo de clase desactivado", "info");
  };

  const confirmToggleType = () => {
    if (!typeToggleTarget) return;
    setTypes((current) =>
      current.map((item) => item.id === typeToggleTarget.id ? { ...item, active: false } : item)
    );
    notify("Tipo de clase desactivado. Las sesiones existentes se conservan.", "info");
    setTypeToggleTarget(null);
  };

  const gymClasses = useMemo(() => {
    const bookedByClass = getOccupancyByClass(bookings);
    return resolveGymClasses(types, sessions).map((gymClass) => ({
      ...gymClass,
      booked: bookedByClass.get(gymClass.id) ?? 0,
    }));
  }, [types, sessions, bookings]);

  const openReservations = (gymClass: GymClass) => {
    setSelectedClassId(gymClass.id);
    setView("reservations");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            {view === "calendar"
              ? "Clases"
              : view === "reservations"
                ? "Reservas de clases"
                : "Tipos de clase"}
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            {view === "calendar"
              ? "Calendario administrativo"
              : view === "reservations"
                ? "Consulta las inscripciones y los participantes de las clases programadas"
                : "Configura el catálogo de clases disponibles para programar sesiones"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {view === "calendar" && (
            <Button onClick={openCreate}><Plus size={18} /> CREAR CLASE</Button>
          )}
          {view === "types" && (
            <Button onClick={openTypeCreate}><Plus size={18} /> CREAR TIPO</Button>
          )}
        </div>
      </div>

      <div className="flex w-fit items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
        <button
          type="button"
          onClick={() => setView("calendar")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
            view === "calendar"
              ? "bg-stadio-red text-white"
              : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
          }`}
        >
          <CalendarDays size={14} /> CALENDARIO
        </button>
        <button
          type="button"
          onClick={() => setView("reservations")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
            view === "reservations"
              ? "bg-stadio-red text-white"
              : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
          }`}
        >
          <Ticket size={14} /> RESERVAS
        </button>
        <button
          type="button"
          onClick={() => setView("types")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
            view === "types"
              ? "bg-stadio-red text-white"
              : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
          }`}
        >
          <BookOpen size={14} /> TIPOS DE CLASE
        </button>
      </div>

      <div className={view === "calendar" ? "" : "hidden"}>
        <ClassesCalendar
          classes={gymClasses}
          onEdit={startEdit}
          onDelete={setDeleteTarget}
          onOpenReservations={openReservations}
        />
      </div>

      {view === "reservations" && (
        <ClassReservationsPanel
          classes={gymClasses}
          selectedClassId={selectedClassId}
          onSelectClass={setSelectedClassId}
        />
      )}

      {view === "types" && (
        <ClassTypesPanel
          types={types}
          sessions={sessions}
          onEdit={openTypeEdit}
          onToggle={toggleType}
        />
      )}

      <Modal
        open={createOpen || !!editing}
        onClose={closeModal}
        title={editing ? "Editar clase" : "Crear clase"}
      >
        <div className="space-y-3">
          <Field label="Tipo de clase">
            <Select value={selectedTypeId} onChange={(e) => applyClassType(e.target.value)} disabled={!!editing}>
              {types.filter((type) => type.active || type.id === selectedTypeId).map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </Select>
          </Field>
          {!editing && (
            <Field label="Días de los que generar sesiones">
              <div className="flex flex-wrap gap-2">
                {weekDays.map((w) => {
                  const active = days.includes(w);
                  return (
                    <button
                      key={w}
                      type="button"
                      onClick={() => toggleDay(w)}
                      className={`grid h-10 w-10 place-items-center rounded-lg border font-bold transition-colors ${
                        active
                          ? "border-stadio-red bg-stadio-red text-white"
                          : "border-gray-200 dark:border-white/15 text-stadio-black dark:text-white hover:border-stadio-red/50"
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-xs text-stadio-gray">
                Crea una sesión por cada fecha de este mes con el día marcado. Después podrás editar cada sesión por separado.
              </p>
            </Field>
          )}

          <div className="relative -mx-3 rounded-xl bg-stadio-gray-light/40 dark:bg-white/5 px-3 py-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stadio-gray">
              <Pencil size={12} />
              {editing && editing.session
                ? `Datos de la sesión · ${fmtShortDate(editing.session.date)} (solo este día)`
                : "Datos de cada sesión generada"}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hora">
                <Select value={time} onChange={(e) => setTime(e.target.value)}>
                  {times.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
              <Field label="Duración">
                <Select value={duration} onChange={(e) => setDuration(e.target.value)}>
                  {durations.map((d) => <option key={d} value={d}>{d}</option>)}
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Monitor/instructor">
                <Select value={trainer} onChange={(e) => setTrainer(e.target.value)}>
                  {trainers.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
              <Field label="Sala">
                <Select value={room} onChange={(e) => setRoom(e.target.value)}>
                  {rooms.map((r) => <option key={r} value={r}>{r}</option>)}
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Capacidad">
                <Input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
              </Field>
            </div>
            <Field label="Material / Equipamiento">
              <EquipmentMultiSelect
                options={equipmentList.map((item) => item.name)}
                value={materials}
                onChange={setMaterials}
                emptyMessage="No hay equipamiento registrado en Instalaciones."
              />
            </Field>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Button className="w-full" onClick={saveClass}>
              {editing ? "GUARDAR CAMBIOS" : "CREAR CLASE"}
            </Button>
          </div>
        </div>
      </Modal>

      <Confirmation
        open={!!deleteTarget}
        title="Eliminar sesión"
        message={
          deleteTarget
            ? `¿Eliminar la sesión de "${deleteTarget.name}" del ${fmtShortDate(deleteTarget.date)}? Esta acción solo afecta a este día.`
            : ""
        }
        confirmLabel="Eliminar"
        onConfirm={() => {
          if (deleteTarget) {
            setSessions((s) => s.filter((sc) => sc.id !== deleteTarget.id));
            notify("Sesión eliminada", "info");
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
        danger
      />

      <Confirmation
        open={!!typeToggleTarget}
        title="Desactivar tipo de clase"
        message={`El tipo "${typeToggleTarget?.name ?? ""}" tiene sesiones próximas. Las sesiones existentes se conservarán, pero el tipo no aparecerá al crear nuevas sesiones. ¿Quieres desactivarlo?`}
        confirmLabel="Sí, desactivar"
        onConfirm={confirmToggleType}
        onCancel={() => setTypeToggleTarget(null)}
        danger
      />

      <Modal
        open={typeCreateOpen || !!typeDraft}
        onClose={() => { setTypeCreateOpen(false); setTypeDraft(null); }}
        title={typeDraft?.id ? "Editar tipo de clase" : "Crear tipo de clase"}
        size="lg"
      >
        {typeDraft && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre">
                <Input value={typeDraft.name} onChange={(e) => setTypeDraft((d) => d ? { ...d, name: e.target.value } : d)} placeholder="Ej. Spinning" />
              </Field>
              <Field label="Categoría">
                <Input value={typeDraft.category ?? ""} onChange={(e) => setTypeDraft((d) => d ? { ...d, category: e.target.value } : d)} placeholder="Ej. Cardio" />
              </Field>
              <Field label="Nivel / intensidad">
                <Input value={typeDraft.level ?? ""} onChange={(e) => setTypeDraft((d) => d ? { ...d, level: e.target.value } : d)} placeholder="Ej. Todos los niveles" />
              </Field>
              <Field label="Duración predeterminada">
                <Select value={typeDraft.defaultDuration ?? "45 min"} onChange={(e) => setTypeDraft((d) => d ? { ...d, defaultDuration: e.target.value } : d)}>
                  {durations.map((item) => <option key={item} value={item}>{item}</option>)}
                </Select>
              </Field>
              <Field label="Capacidad predeterminada">
                <Input type="number" min={1} value={String(typeDraft.defaultCapacity ?? 20)} onChange={(e) => setTypeDraft((d) => d ? { ...d, defaultCapacity: Number(e.target.value) } : d)} />
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                <input
                  type="checkbox"
                  checked={typeDraft.active ?? true}
                  onChange={(e) => setTypeDraft((d) => d ? { ...d, active: e.target.checked } : d)}
                />
                Tipo activo
              </label>
            </div>
            <Field label="Descripción">
              <Textarea rows={3} value={typeDraft.description} onChange={(e) => setTypeDraft((d) => d ? { ...d, description: e.target.value } : d)} placeholder="Describe la clase, intensidad, estilo…" />
            </Field>
            <Field label="Material necesario">
              <EquipmentMultiSelect
                options={equipmentList.map((item) => item.name)}
                value={typeDraft.materials ?? []}
                onChange={(materials) => setTypeDraft((draft) => draft ? { ...draft, materials } : draft)}
                emptyMessage="No hay equipamiento registrado en Instalaciones."
              />
            </Field>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => { setTypeCreateOpen(false); setTypeDraft(null); }}>Cancelar</Button>
              <Button className="flex-1" onClick={saveType}>{typeDraft.id ? "GUARDAR CAMBIOS" : "CREAR TIPO"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}