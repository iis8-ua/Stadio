import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Clock, User, MapPin, Users, Dumbbell, Pencil } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { BackButton } from "../../components/BackButton";
import { ErrorState } from "../../components/EmptyState";
import { ClassAttendeesModal } from "../../components/ClassAttendeesModal";
import { ClassSessionEditModal } from "../../components/ClassSessionEditModal";
import { classTypes, classSessions, resolveGymClasses, fmtShortDate } from "../../data/classes";
import { findEmployeeById } from "../../data/employees";
import { getClassMaterials } from "../../features/classes/classMaterials";
import {
  applyClassSessionOverrides,
  useClassSessionOverrides,
} from "../../features/classes/classSessionOverrides";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { getEffectivePermissions, useRoles } from "../../features/settings/rolePermissions";

export function TrainerClassDetail() {
  const { id } = useParams();
  const { trainerEmployeeId, role, trainerProfile } = useAuth();
  const roleConfigs = useRoles();
  const classOverrides = useClassSessionOverrides();
  const [attendeesOpen, setAttendeesOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const c = useMemo(
    () =>
      applyClassSessionOverrides(resolveGymClasses(classTypes, classSessions), classOverrides).find(
        (g) => g.id === id
      ),
    [id, classOverrides]
  );

  if (!c) return <ErrorState title="Clase no encontrada" />;

  const trainer = findEmployeeById(trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID);
  const assignedType = classTypes.find((type) => type.name === c.name);
  const isOwnClass = Boolean(assignedType && trainer?.classIds.includes(assignedType.id));
  const canEdit =
    isOwnClass &&
    getEffectivePermissions(role, trainerProfile, roleConfigs).includes("clases.editar");

  const materials = getClassMaterials(c.id, c.materials ?? []);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <BackButton />

      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-stadio-red to-red-800 p-5">
          <Badge variant="neutral">{fmtShortDate(c.date)} · {c.time}</Badge>
          <h1 className="mt-3 text-2xl font-extrabold text-white">{c.name}</h1>
          <p className="mt-1 text-sm text-white/70">{c.duration}</p>
        </div>

        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InfoRow icon={Clock} label="Hora" value={c.time} />
            <InfoRow icon={User} label="Monitor/instructor" value={c.trainer} />
            <InfoRow icon={MapPin} label="Sala" value={c.room} />
            <InfoRow icon={Users} label="Plazas" value={`${c.booked}/${c.capacity}`} />
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil size={14} /> Editar clase
              </Button>
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-stadio-black dark:text-white">Descripción</h3>
            <p className="mt-1 text-sm text-stadio-gray-dark dark:text-white/60">{c.description}</p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-stadio-black dark:text-white">
              Material / equipamiento
            </h3>
            {materials.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {materials.map((material) => (
                  <span
                    key={material}
                    className="inline-flex items-center gap-1 rounded-full bg-stadio-red/10 px-2.5 py-1 text-xs font-bold text-stadio-red"
                  >
                    <Dumbbell size={12} /> {material}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
                Sin material registrado.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                <Users size={17} />
              </span>
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">Asistentes</p>
                <p className="text-xs text-stadio-gray">
                  {c.booked} de {c.capacity} plazas ocupadas
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setAttendeesOpen(true)}>
              <Users size={14} />
            </Button>
          </div>
        </CardBody>
      </Card>

      <ClassAttendeesModal
        gymClass={attendeesOpen ? c : null}
        onClose={() => setAttendeesOpen(false)}
      />
      <ClassSessionEditModal
        gymClass={editOpen ? c : null}
        onClose={() => setEditOpen(false)}
      />
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
      <Icon size={18} className="text-stadio-red" />
      <div className="min-w-0">
        <p className="text-xs text-stadio-gray">{label}</p>
        <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{value}</p>
      </div>
    </div>
  );
}
