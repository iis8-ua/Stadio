import { useParams } from "react-router-dom";
import { CalendarDays, CalendarRange, Clock, Mail, Phone, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "../../components/Badge";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { BackButton } from "../../components/BackButton";
import { ErrorState } from "../../components/EmptyState";
import { ProfileView } from "../../components/ProfileView";
import { AccountAccessCard } from "../../components/accounts/AccountAccessCard";
import { EmployeeScheduleCalendar } from "../../components/admin/EmployeeScheduleCalendar";
import { employees, roleLabel } from "../../data/employees";
import { useTrainerProfile } from "../../features/profile/userProfile";

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function AdminEmployeeDetail() {
  const { id } = useParams();
  const profile = useTrainerProfile(id ?? "");
  const e = employees.find((x) => x.id === id);
  if (!e) return <ErrorState title="Empleado no encontrado" />;

  return (
    <div className="space-y-5">
      <BackButton />

      <ProfileView
        initials={e.initials}
        avatar={profile.avatar}
        name={e.name}
        badges={
          <>
            {e.roles.map((role) => (
              <Badge key={role} variant="info">
                {roleLabel([role])}
              </Badge>
            ))}
          </>
        }
      >
        <AccountAccessCard kind="employee" refId={e.id} name={e.name} />

        <EmployeeScheduleCalendar employee={e} />

        <Card>
          <CardHeader title="DATOS PERSONALES Y DE CONTACTO" />
          <CardBody className="space-y-3">
            <ContactRow icon={User} label="Nombre y apellidos" value={e.name} empty="Sin nombre registrado" />
            <ContactRow icon={Mail} label="Correo electrónico" value={e.email} empty="Sin correo registrado" />
            <ContactRow icon={Phone} label="Teléfono" value={e.phone} empty="Sin teléfono registrado" />
            <ContactRow icon={User} label="Sexo" value={e.sex} empty="Sin especificar" />
            <ContactRow icon={CalendarDays} label="Fecha de nacimiento" value={e.birthDate} empty="Sin fecha registrada" />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="DATOS LABORALES" />
          <CardBody className="space-y-3">
            <ContactRow icon={Clock} label="Horario" value={e.schedule} empty="Sin horario asignado" />
            <ContactRow
              icon={CalendarRange}
              label="Disponibilidad"
              value={e.availability}
              empty="Sin disponibilidad registrada"
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="PERIODOS DE VACACIONES"
            action={<Badge variant="neutral">{e.vacations.length}</Badge>}
          />
          <CardBody className="space-y-2">
            {e.vacations.length === 0 ? (
              <p className="text-sm text-stadio-gray dark:text-white/50">Sin vacaciones registradas.</p>
            ) : (
              e.vacations.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-xl border border-gray-100 p-3 dark:border-white/10"
                >
                  <span className="text-sm font-semibold text-stadio-black dark:text-white">
                    {fmtDate(v.start)} - {fmtDate(v.end)}
                  </span>
                  <Badge variant="warning">Vacaciones</Badge>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </ProfileView>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  empty,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  empty: string;
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">{label}</p>
        {value ? (
          <p className="break-words text-stadio-gray-dark dark:text-white/70">{value}</p>
        ) : (
          <p className="italic text-stadio-gray dark:text-white/40">{empty}</p>
        )}
      </div>
    </div>
  );
}
