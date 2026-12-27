import { Clock, DoorOpen, Dumbbell, Users, User, Pencil, Trash2, Ticket } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Modal } from "./Modal";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { ProfileAvatar } from "./ProfileAvatar";
import { getEnrolledMembers, fmtShortDate } from "../data/classes";
import { findEmployeeByName } from "../data/employees";
import { findClientByName } from "../data/users";
import { getClassMaterials } from "../features/classes/classMaterials";
import type { GymClass } from "../types";

interface ClassDetailModalProps {
  gymClass: GymClass | null;
  onClose: () => void;
  onEdit?: (c: GymClass) => void;
  onDelete?: (c: GymClass) => void;
  onViewReservations?: (c: GymClass) => void;
  showAttendees?: boolean;
}

export function ClassDetailModal({
  gymClass,
  onClose,
  onEdit,
  onDelete,
  onViewReservations,
  showAttendees = true,
}: ClassDetailModalProps) {
  return (
    <Modal open={!!gymClass} onClose={onClose} title={gymClass ? "Detalle de clase" : ""} size="lg">
      {gymClass && (
        <ClassDetailContent
          key={gymClass.id}
          gymClass={gymClass}
          onClose={onClose}
          onEdit={onEdit}
          onDelete={onDelete}
          onViewReservations={onViewReservations}
          showAttendees={showAttendees}
        />
      )}
    </Modal>
  );
}

function ClassDetailContent({
  gymClass,
  onClose,
  onEdit,
  onDelete,
  onViewReservations,
  showAttendees,
}: {
  gymClass: GymClass;
  onClose: () => void;
  onEdit?: (c: GymClass) => void;
  onDelete?: (c: GymClass) => void;
  onViewReservations?: (c: GymClass) => void;
  showAttendees: boolean;
}) {
  const navigate = useNavigate();
  const materials = getClassMaterials(gymClass.id, gymClass.materials ?? []);
  const members = getEnrolledMembers(gymClass.id, gymClass.day, gymClass.booked);
  const trainer = findEmployeeByName(gymClass.trainer);

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-stadio-red to-red-800 p-5">
        <Badge variant="neutral">{fmtShortDate(gymClass.date)} · {gymClass.time}</Badge>
        <h3 className="mt-3 text-2xl font-extrabold text-white">{gymClass.name}</h3>
        <p className="mt-1 text-sm text-white/70">{gymClass.duration}</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <DetailRow icon={Clock} label="Hora" value={gymClass.time} />
        <DetailRow
          icon={User}
          label="Monitor/instructor"
          value={gymClass.trainer}
          onClick={trainer ? () => navigate(`/admin/employees/${trainer.id}`) : undefined}
        />
        <DetailRow icon={DoorOpen} label="Sala" value={gymClass.room} />
        <DetailRow icon={Users} label="Plazas" value={`${gymClass.booked}/${gymClass.capacity}`} />
      </div>

      <div>
        <h3 className="text-sm font-bold text-stadio-black dark:text-white">Descripción</h3>
        <p className="mt-1 text-sm text-stadio-gray-dark dark:text-white/60">{gymClass.description}</p>
      </div>

      <div>
        <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-stadio-gray">Material / Equipamiento</p>
        {materials.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {materials.map((m, i) => (
              <span key={`${m}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-stadio-red/10 px-2.5 py-1 text-xs font-bold text-stadio-red">
                <Dumbbell size={12} /> {m}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-stadio-gray dark:text-white/50">Sin material registrado</p>
        )}
      </div>

      {showAttendees && (
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">Apuntados ({gymClass.booked})</p>
            <Badge variant={gymClass.booked >= gymClass.capacity ? "error" : "success"}>
              {gymClass.booked >= gymClass.capacity ? "Completa" : "Plazas disponibles"}
            </Badge>
          </div>
          <ul className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {members.map((m) => {
              const member = findClientByName(m.name);
              const inner = (
                <>
                  <ProfileAvatar
                    kind="client"
                    id={member?.id}
                    initials={m.initials}
                    size="sm"
                  />
                  <span className="truncate text-xs font-semibold text-stadio-black dark:text-white">{m.name}</span>
                </>
              );
              const base =
                "flex items-center gap-2 rounded-lg border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 px-2.5 py-1.5";
              return (
                <li key={m.id}>
                  {member ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/clients/${member.id}`)}
                      className={`${base} w-full text-left transition-colors hover:border-stadio-red/50`}
                    >
                      {inner}
                    </button>
                  ) : (
                    <div className={base}>{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {(onEdit || onDelete || onViewReservations) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {onViewReservations && (
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => {
                onClose();
                onViewReservations(gymClass);
              }}
            >
              <Ticket size={15} /> Ver reservas
            </Button>
          )}
          {onEdit && (
            <Button variant="primary" className="flex-1" onClick={() => { onClose(); onEdit(gymClass); }}>
              <Pencil size={15} /> Editar
            </Button>
          )}
          {onDelete && (
            <Button variant="danger" className="flex-1" onClick={() => { onClose(); onDelete(gymClass); }}>
              <Trash2 size={15} /> Eliminar
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function DetailRow({ icon: Icon, label, value, onClick }: { icon: typeof User; label: string; value: string; onClick?: () => void }) {
  const content = (
    <>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">{label}</p>
        <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{value}</p>
      </div>
    </>
  );
  const className =
    "flex items-center gap-2.5 rounded-xl border border-gray-100 dark:border-white/10 bg-white dark:bg-white/5 px-3 py-2.5";
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${className} text-left transition-colors hover:border-stadio-red/50`}>
        {content}
      </button>
    );
  }
  return <div className={className}>{content}</div>;
}
