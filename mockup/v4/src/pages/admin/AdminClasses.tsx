import { useMemo, useState } from "react";
import { Plus, Pencil } from "lucide-react";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Confirmation } from "../../components/Confirmation";
import { Field, Input, Select, Textarea } from "../../components/Input";
import { ClassesCalendar } from "../../components/ClassesCalendar";
import { ClassCreationWizardModal } from "../../components/admin/ClassCreationWizardModal";
import { ClassReservationsPanel } from "../../components/admin/ClassReservationsPanel";
import { ClassTypesPanel } from "../../components/admin/ClassTypesPanel";
import { EquipmentMultiSelect } from "../../components/admin/EquipmentMultiSelect";
import { dayLetterFromDate, resolveGymClasses, fmtShortDate } from "../../data/classes";
import { getClassInstructors } from "../../data/employees";
import { useAdminBookings } from "../../data/adminBookings";
import { getOccupancyByClass } from "../../features/classes/classReservations";
import {
  updateClassSessions,
  updateClassTypes,
  useClassAdminState,
} from "../../features/classes/classAdminStore";
import { useEquipmentState } from "../../features/facilities/facilitiesStore";
import type { ClassType, ClassSession, GymClass } from "../../types";
import { useToast } from "../../hooks/useToast";
import { appendAudit } from "../../features/settings/auditLog";

const times = ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"];

const rooms = ["Sala A", "Sala B", "Sala C", "Box", "Ring"];

const makeId = (n: string) => n.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "");

type EditScope = "single" | "following" | "series";

function isSameSeries(target: ClassSession, other: ClassSession): boolean {
  if (target.id === other.id) return false;
  if (target.seriesId || other.seriesId) {
    return Boolean(target.seriesId && target.seriesId === other.seriesId);
  }
  return (
    target.classTypeId === other.classTypeId &&
    target.time === other.time &&
    dayLetterFromDate(target.date) === dayLetterFromDate(other.date)
  );
}

function sessionsForScope(
  sessions: ClassSession[],
  target: ClassSession,
  scope: EditScope
): ClassSession[] {
  if (scope === "single") return [target];
  return sessions.filter((session) => {
    if (!isSameSeries(target, session)) return false;
    if (scope === "following") return session.date >= target.date;
    return true;
  }).concat([target]);
}

export function AdminClasses() {
  const { notify } = useToast();
  const { types, sessions } = useClassAdminState();
  const setTypes = updateClassTypes;
  const setSessions = updateClassSessions;
  const [view, setView] = useState<"calendar" | "reservations" | "types">("calendar");
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const bookings = useAdminBookings();
  const equipmentList = useEquipmentState();
  const [editing, setEditing] = useState<{ type: ClassType; session: ClassSession | null } | null>(null);
  const [editScope, setEditScope] = useState<EditScope>("single");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GymClass | null>(null);
  const [typeToggleTarget, setTypeToggleTarget] = useState<ClassType | null>(null);
  const [typeDraft, setTypeDraft] = useState<ClassType | null>(null);
  const [typeCreateOpen, setTypeCreateOpen] = useState(false);

  const [time, setTime] = useState("18:30");
  const [duration, setDuration] = useState("45 min");
  const [trainer, setTrainer] = useState("Carlos");
  const [room, setRoom] = useState("Sala A");
  const [capacity, setCapacity] = useState("20");
  const [materials, setMaterials] = useState<string[]>([]);

  const trainerOptions = [...new Set(getClassInstructors().map((employee) => employee.name.split(" ")[0]))];
  if (trainer && !trainerOptions.includes(trainer)) trainerOptions.push(trainer);
  const editMaterialOptions = [
    ...new Set([
      ...equipmentList.map((item) => item.name),
      ...materials,
      ...(editing?.type.materials ?? []),
    ]),
  ].sort((a, b) => a.localeCompare(b, "es"));

  const closeModal = () => {
    setCreateOpen(false);
    setEditing(null);
  };

  const openCreate = () => {
    const type = types.find((item) => item.active);
    if (!type) {
      notify("Crea primero un tipo de clase activo", "warning");
      return;
    }
    setCreateOpen(true);
  };

  const startEdit = (c: GymClass) => {
    const session = sessions.find((s) => s.id === c.id);
    if (!session) return;
    const type = types.find((t) => t.id === session.classTypeId);
    if (!type) return;
    setEditing({ type, session });
    setTime(session.time);
    setDuration(session.duration);
    setTrainer(session.trainer);
    setRoom(session.room);
    setCapacity(String(session.capacity));
    setMaterials(session.materials ?? []);
    setEditScope("single");
    setCreateOpen(false);
  };

  const saveClass = () => {
    if (!editing?.session) return;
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

    const targets = sessionsForScope(sessions, editing.session, editScope);
    const targetIds = new Set(targets.map((session) => session.id));
    const occupiedByClass = getOccupancyByClass(bookings);
    const capacityConflict = targets.find(
      (session) => capacityNumber < (occupiedByClass.get(session.id) ?? 0)
    );
    if (capacityConflict) {
      notify("La capacidad no puede ser inferior a las reservas activas", "warning");
      return;
    }
    setSessions((prev) =>
      prev.map((sc) =>
        targetIds.has(sc.id)
          ? { ...sc, time, duration, trainer, room, capacity: capacityNumber, materials }
          : sc
      )
    );
    appendAudit(
      "Clases",
      targetIds.size > 1
        ? `Actualización de ${targetIds.size} sesiones de ${editing.type.name}.`
        : `Actualización de la sesión de ${editing.type.name}.`,
      editing.type.name
    );
    notify(targetIds.size > 1 ? `${targetIds.size} clases actualizadas` : "Clase actualizada");
    setEditing(null);
  };

  const openTypeCreate = () => {
    setTypeDraft({
      id: "",
      name: "",
      description: "",
      category: "",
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

  const relatedSeriesCount = editing?.session
    ? sessions.filter((session) => isSameSeries(editing.session!, session)).length
    : 0;
  const targetSessionCount = editing?.session
    ? sessionsForScope(sessions, editing.session, editScope).length
    : 0;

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
          CALENDARIO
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
          RESERVAS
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
          TIPOS DE CLASE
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
          onEdit={openTypeEdit}
          onToggle={toggleType}
        />
      )}

      <Modal
        open={!!editing}
        onClose={closeModal}
        title="Editar clase"
      >
        <div className="space-y-3">
          <Field label="Tipo de clase">
            <Input value={editing?.type.name ?? ""} disabled />
          </Field>

          <div className="relative -mx-3 rounded-xl bg-stadio-gray-light/40 dark:bg-white/5 px-3 py-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stadio-gray">
              <Pencil size={12} />
              {editing?.session
                ? `Datos de la sesión · ${fmtShortDate(editing.session.date)}`
                : "Datos de la sesión"}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hora">
                <Select value={time} onChange={(e) => setTime(e.target.value)}>
                  {times.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
              <Field label="Duración (min)">
                <Input
                  type="number"
                  min={1}
                  value={duration.replace(/\D/g, "")}
                  onChange={(e) => setDuration(e.target.value ? `${e.target.value} min` : "")}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Monitor/instructor">
                <Select value={trainer} onChange={(e) => setTrainer(e.target.value)}>
                  {trainerOptions.map((t) => <option key={t} value={t}>{t}</option>)}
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
                options={editMaterialOptions}
                value={materials}
                onChange={setMaterials}
                emptyMessage="No hay equipamiento registrado en Instalaciones."
              />
            </Field>
          </div>

          {relatedSeriesCount > 0 && (
            <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">
                Aplicar cambios a
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {([
                  ["single", "Solo esta sesión", 1],
                  ["following", "Esta y las siguientes", targetSessionCount],
                  ["series", "Toda la serie", relatedSeriesCount + 1],
                ] as [EditScope, string, number][]).map(([value, label, count]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setEditScope(value)}
                    aria-pressed={editScope === value}
                    className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                      editScope === value
                        ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                        : "border-gray-200 hover:border-stadio-red/40 dark:border-white/10"
                    }`}
                  >
                    <span className="block text-xs font-bold text-stadio-black dark:text-white">
                      {label}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-stadio-gray">
                      {count} {count === 1 ? "sesión" : "sesiones"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <Button className="w-full" onClick={saveClass}>
              GUARDAR CAMBIOS
            </Button>
          </div>
        </div>
      </Modal>

      {createOpen && (
        <ClassCreationWizardModal
          types={types}
          sessions={sessions}
          onClose={() => setCreateOpen(false)}
          onCreate={(newSessions, type) => {
            setSessions((current) => [...current, ...newSessions]);
            appendAudit(
              "Clases",
              `Creación de ${newSessions.length} ${newSessions.length === 1 ? "sesión" : "sesiones"} de ${type.name}.`,
              type.name
            );
            notify(
              newSessions.length === 1
                ? "Clase creada"
                : `${newSessions.length} clases creadas`,
              "success"
            );
            setCreateOpen(false);
          }}
        />
      )}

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
              <Field label="Duración (min)">
                <Input
                  type="number"
                  min={1}
                  value={(typeDraft.defaultDuration ?? "").replace(/\D/g, "")}
                  onChange={(e) => setTypeDraft((d) => d ? { ...d, defaultDuration: e.target.value ? `${e.target.value} min` : "" } : d)}
                />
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
              <Textarea rows={3} value={typeDraft.description} onChange={(e) => setTypeDraft((d) => d ? { ...d, description: e.target.value } : d)} placeholder="Describe la clase, estilo, dinámica…" />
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