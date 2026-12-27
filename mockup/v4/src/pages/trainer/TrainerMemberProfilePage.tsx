import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { CalendarDays, Dumbbell, Mail, Phone, Target, Trophy, User, UserCheck } from "lucide-react";
import { BackButton } from "../../components/BackButton";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { ErrorState } from "../../components/EmptyState";
import { WorkoutTrendCard } from "../../components/WorkoutTrendCard";
import { ClientWorkoutHistory } from "../../components/ClientWorkoutHistory";
import { PlayerLevelBadge } from "../../components/sports/PlayerLevelBadge";
import { ClientBehaviorCard } from "../../components/sports/ClientBehaviorCard";
import { useClients } from "../../features/clients/clientsStore";
import { useClientMembership } from "../../features/membership/membershipStore";
import { useClientProfile } from "../../features/profile/clientProfile";
import { buildCommunityWorkouts } from "../../features/community/communityTraining";
import { mergeTrainingHistory, useClientRecordedTrainings } from "../../features/training/trainingLogs";

export function TrainerMemberProfilePage() {
  const { id } = useParams();
  const clients = useClients();
  const membership = useClientMembership(id ?? "");
  const profile = useClientProfile(id ?? "");
  const recordedWorkouts = useClientRecordedTrainings(id ?? "");
  const client = clients.find((item) => item.id === id);
  const workouts = useMemo(
    () =>
      client
        ? mergeTrainingHistory(buildCommunityWorkouts(client.id), recordedWorkouts)
        : [],
    [client, recordedWorkouts]
  );

  if (!client) return <ErrorState title="Cliente no encontrado" />;

  const showPadelLevel = membership.addons.includes("padel");
  const showTennisLevel = membership.addons.includes("tennis");
  const hasSportLevel = showPadelLevel || showTennisLevel;

  return (
    <div className="space-y-5">
      <BackButton />

      <Card>
        <CardBody className="flex flex-col items-center gap-5 py-6 sm:flex-row sm:gap-6">
          <ProfileAvatar
            kind="client"
            id={client.id}
            initials={client.initials}
            size="lg"
          />

          <div className="text-center sm:flex-1 sm:text-left">
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              {profile.name || client.name}
            </h1>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
              {profile.email || client.email}
            </p>

            <div className="mt-4 inline-flex items-center gap-3 rounded-2xl bg-stadio-red/10 px-4 py-2.5">
              <Dumbbell size={22} className="text-stadio-red" />
              <span className="text-2xl font-extrabold leading-none text-stadio-black dark:text-white">
                {workouts.length}
              </span>
              <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                entrenamientos
                <br />
                completados
              </span>
            </div>
          </div>
        </CardBody>
      </Card>

      {hasSportLevel && (
        <Card>
          <CardHeader
            title="NIVEL DEPORTIVO"
            subtitle="Nivel de los deportes incluidos en su tipo de socio"
            action={<Trophy size={18} className="text-stadio-gray" />}
          />
          <CardBody className="flex flex-wrap items-center gap-2">
            {showPadelLevel && (
              <PlayerLevelBadge clientId={client.id} sport="padel" showSport />
            )}
            {showTennisLevel && (
              <PlayerLevelBadge clientId={client.id} sport="tennis" showSport />
            )}
          </CardBody>
        </Card>
      )}

      {hasSportLevel && <ClientBehaviorCard clientId={client.id} />}

      <div className="grid gap-5 sm:grid-cols-2">
        <Card>
          <CardHeader
            title="CONTACTO"
            action={<UserCheck size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-3">
            <InfoRow icon={Mail} label="Email" value={profile.email || client.email} />
            <InfoRow icon={Phone} label="Teléfono" value={profile.phone || client.phone} />
            <InfoRow icon={User} label="Sexo" value={profile.sex || client.sex} />
            <InfoRow
              icon={CalendarDays}
              label="Fecha de nacimiento"
              value={profile.birthDate || client.birthDate}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="OBJETIVOS"
            action={<Target size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-3">
            <InfoRow icon={Target} label="Objetivo" value={profile.goal || client.goal} />
            <InfoRow
              icon={CalendarDays}
              label="Frecuencia"
              value={profile.frequency || client.frequency}
            />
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

      <WorkoutTrendCard workouts={workouts} />
      <ClientWorkoutHistory
        workouts={workouts}
        title="ENTRENAMIENTOS FINALIZADOS"
        showExerciseLinks={false}
      />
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
        <p className="break-words text-sm font-semibold text-stadio-black dark:text-white">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}
