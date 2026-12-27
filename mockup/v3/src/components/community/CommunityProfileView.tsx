import type { ReactNode } from "react";
import { Dumbbell, Trophy } from "lucide-react";
import { Card, CardBody } from "../Card";
import { Avatar } from "../Avatar";
import { ProfileAvatar, type ProfileAvatarKind } from "../ProfileAvatar";
import { BackButton } from "../BackButton";
import { AchievementCard } from "../AchievementCard";
import { LevelProgress } from "../LevelProgress";
import { WorkoutTrendCard } from "../WorkoutTrendCard";
import { ClientWorkoutHistory } from "../ClientWorkoutHistory";
import type { CommunityUser } from "../../features/community/communityData";
import {
  achievementUnlockedBy,
  useCommunityAchievements,
} from "../../features/community/communityStore";
import type { FinishedTraining } from "../../features/training/trainingHistory";

interface CommunityProfileViewProps {
  user: CommunityUser;
  workouts: FinishedTraining[];
  /** Información adicional bajo el nivel, por ejemplo contacto en la ficha admin. */
  headerMeta?: ReactNode;
  /** Secciones extra antes de logros, estadísticas e historial. */
  beforeAchievements?: ReactNode;
  historyTitle?: string;
  showExerciseLinks?: boolean;
  avatarKind?: ProfileAvatarKind;
  avatarId?: string;
}

/**
 * Estructura visual compartida por el perfil público de la comunidad y la ficha
 * administrativa de un cliente. Así ambos portales mantienen el mismo diseño.
 */
export function CommunityProfileView({
  user,
  workouts,
  headerMeta,
  beforeAchievements,
  historyTitle = "MIS ENTRENAMIENTOS FINALIZADOS",
  showExerciseLinks = true,
  avatarKind,
  avatarId,
}: CommunityProfileViewProps) {
  const storedAchievements = useCommunityAchievements();
  const achievements = storedAchievements
    .filter((achievement) => achievement.active)
    .map((achievement) => ({
      ...achievement,
      unlocked: achievementUnlockedBy(achievement.id).includes(user.id),
    }));

  return (
    <div className="space-y-5">
      <BackButton />

      <Card>
        <CardBody className="flex flex-col items-center gap-5 py-6 sm:flex-row sm:gap-6">
          {avatarKind ? (
            <ProfileAvatar
              kind={avatarKind}
              id={avatarId}
              initials={user.initials}
              size="lg"
            />
          ) : (
            <Avatar initials={user.initials} size="lg" />
          )}

          <div className="text-center sm:flex-1 sm:text-left">
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              {user.name}
            </h1>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">{user.level}</p>

            {headerMeta && <div className="mt-2">{headerMeta}</div>}

            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl bg-stadio-red/10 px-4 py-2.5">
                <Dumbbell size={20} className="text-stadio-red" />
                <span className="text-xl font-extrabold leading-none text-stadio-black dark:text-white">
                  {user.stats.entrenamientos}
                </span>
                <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                  entrenamientos
                </span>
              </div>
              <div className="inline-flex items-center gap-2 rounded-2xl bg-stadio-red/10 px-4 py-2.5">
                <Trophy size={20} className="text-stadio-red" />
                <span className="text-xl font-extrabold leading-none text-stadio-black dark:text-white">
                  {user.points.toLocaleString("es-ES")}
                </span>
                <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">puntos</span>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      <LevelProgress points={user.points} />

      {beforeAchievements}

      <Card>
        <CardBody className="space-y-3">
          <h2 className="text-sm font-bold text-stadio-black dark:text-white">LOGROS Y MEDALLAS</h2>
          {achievements.map((achievement) => (
            <AchievementCard key={achievement.id} achievement={achievement} />
          ))}
        </CardBody>
      </Card>

      <WorkoutTrendCard workouts={workouts} />

      <ClientWorkoutHistory
        workouts={workouts}
        title={historyTitle}
        showExerciseLinks={showExerciseLinks}
      />
    </div>
  );
}
