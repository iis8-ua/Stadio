import type { LucideIcon } from "lucide-react";
import { CalendarDays, Clock, Mail, Phone, User } from "lucide-react";
import { Badge } from "../../components/Badge";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { ErrorState } from "../../components/EmptyState";
import { ProfileView } from "../../components/ProfileView";
import { ProfilePreferencesCard } from "../../components/ProfilePreferencesCard";
import { useAuth } from "../../features/auth/authContext";
import { findEmployeeById, roleLabel } from "../../data/employees";
import { useTrainerProfile } from "../../features/profile/userProfile";

export function MaintenanceProfile() {
  const { maintenanceEmployeeId } = useAuth();
  const employee = findEmployeeById(maintenanceEmployeeId ?? "emp13");
  const profile = useTrainerProfile(maintenanceEmployeeId ?? "emp13");

  if (!employee) {
    return (
      <ErrorState
        title="Perfil no encontrado"
        message="No se ha podido cargar el empleado de mantenimiento."
      />
    );
  }

  return (
    <div className="space-y-5">
      <ProfileView
        initials={employee.initials}
        avatar={profile.avatar}
        name={employee.name}
        badges={
          <>
            <Badge variant="info">Mantenimiento</Badge>
            <Badge variant="neutral">{roleLabel(employee.roles)}</Badge>
          </>
        }
      >
        <Card>
          <CardHeader title="DATOS DE MANTENIMIENTO" />
          <CardBody className="space-y-3">
            <Row icon={User} label="Nombre y apellidos" value={employee.name} />
            <Row icon={Mail} label="Correo electrónico" value={employee.email} />
            <Row icon={Phone} label="Teléfono" value={employee.phone} />
            <Row icon={Clock} label="Horario" value={employee.schedule} />
            <Row icon={CalendarDays} label="Fecha de nacimiento" value={employee.birthDate} />
          </CardBody>
        </Card>
        <ProfilePreferencesCard />
      </ProfileView>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">{label}</p>
        <p className="break-words text-stadio-gray-dark dark:text-white/70">{value || "—"}</p>
      </div>
    </div>
  );
}
