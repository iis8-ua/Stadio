import { useParams } from "react-router-dom";
import { Award, CalendarDays, Clock, Mail, Phone, Sparkles } from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { Badge } from "../../components/Badge";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { ErrorState } from "../../components/EmptyState";
import { ProfileView } from "../../components/ProfileView";
import { useEmployees } from "../../features/employees/employeesStore";
import { useTrainerProfile } from "../../features/profile/userProfile";

export function TrainerPublicProfilePage() {
  const { id } = useParams();
  const employees = useEmployees();
  const profile = useTrainerProfile(id ?? "");
  const trainer = employees.find(
    (employee) =>
      employee.id === id &&
      employee.status === "Activo" &&
      employee.roles.includes("personal")
  );

  if (!trainer) {
    return (
      <div className="space-y-5">
        <BackButton />
        <ErrorState
          title="Entrenador no encontrado"
          message="El entrenador que buscas no está disponible."
        />
      </div>
    );
  }

  const skills = profile.skills ?? [];
  const certifications = profile.certifications ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <BackButton />

      <ProfileView
        initials={trainer.initials}
        avatar={profile.avatar}
        name={profile.name || trainer.name}
        email={profile.email || trainer.email}
        badges={
          <>
            <Badge variant="info">Entrenador personal</Badge>
            {trainer.availability && (
              <Badge variant="neutral">{trainer.availability}</Badge>
            )}
          </>
        }
      >
        <Card>
          <CardHeader title="HORARIO Y CONTACTO" />
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <InfoRow icon={CalendarDays} label="Horario" value={trainer.schedule} />
            <InfoRow
              icon={Clock}
              label="Disponibilidad"
              value={trainer.availability || "No especificada"}
            />
            <InfoRow icon={Mail} label="Email" value={profile.email || trainer.email} />
            <InfoRow icon={Phone} label="Teléfono" value={profile.phone || trainer.phone} />
          </CardBody>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2">
          <Card>
            <CardHeader
              title="HABILIDADES"
              subtitle="Competencias profesionales"
              action={<Sparkles size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              {skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin habilidades registradas.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="CERTIFICACIONES"
              subtitle="Titulaciones y acreditaciones"
              action={<Award size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              {certifications.length > 0 ? (
                <ul className="space-y-1.5">
                  {certifications.map((certification) => (
                    <li
                      key={certification}
                      className="flex items-start gap-2 text-sm text-stadio-gray-dark dark:text-white/70"
                    >
                      <Award size={14} className="mt-0.5 shrink-0 text-stadio-red" />
                      {certification}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin certificaciones registradas.
                </p>
              )}
            </CardBody>
          </Card>
        </div>
      </ProfileView>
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
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
          {label}
        </p>
        <p className="break-words text-sm font-semibold text-stadio-black dark:text-white">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}
