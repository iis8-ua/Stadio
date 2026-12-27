import { useParams } from "react-router-dom";
import { CalendarDays, Mail, Phone, Target, User, UserCheck } from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Avatar } from "../../components/Avatar";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { ErrorState } from "../../components/EmptyState";
import { clients } from "../../data/users";

export function TrainerMemberProfilePage() {
  const { id } = useParams();
  const client = clients.find((item) => item.id === id);

  if (!client) return <ErrorState title="Cliente no encontrado" />;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackButton />

      <Card>
        <CardBody className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar initials={client.initials} color={client.color} size="lg" />
          <div className="flex-1">
            <h1 className="text-xl font-extrabold text-stadio-black dark:text-white">{client.name}</h1>
            <p className="text-sm text-stadio-gray dark:text-white/50">{client.email}</p>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card>
          <CardHeader title="CONTACTO" action={<UserCheck size={18} className="text-stadio-gray" />} />
          <CardBody className="space-y-3">
            <InfoRow icon={Mail} label="Email" value={client.email} />
            <InfoRow icon={Phone} label="Teléfono" value={client.phone} />
            <InfoRow icon={User} label="Sexo" value={client.sex} />
            <InfoRow icon={CalendarDays} label="Fecha de nacimiento" value={client.birthDate} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="OBJETIVOS" action={<Target size={18} className="text-stadio-gray" />} />
          <CardBody className="space-y-3">
            <InfoRow icon={Target} label="Objetivo" value={client.goal} />
            <InfoRow icon={CalendarDays} label="Frecuencia" value={client.frequency} />
            <InfoRow icon={UserCheck} label="Rutina actual" value={client.routine} />
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-stadio-gray">
                <span>Progreso</span>
                <span>{client.progress}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-stadio-green"
                  style={{ width: `${client.progress}%` }}
                />
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-xs text-stadio-gray">{label}</p>
        <p className="break-words text-sm font-semibold text-stadio-black dark:text-white">{value}</p>
      </div>
    </div>
  );
}
