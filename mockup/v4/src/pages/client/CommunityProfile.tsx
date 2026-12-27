import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { Card, CardBody } from "../../components/Card";
import { BackButton } from "../../components/BackButton";
import { ErrorState } from "../../components/EmptyState";
import { CommunityProfileView } from "../../components/community/CommunityProfileView";
import { resolveCommunityIdentity } from "../../features/profile/profileAvatarIdentity";
import { getCommunityUser } from "../../features/community/communityData";
import { buildCommunityWorkouts } from "../../features/community/communityTraining";
import { mergeTrainingHistory, useClientRecordedTrainings } from "../../features/training/trainingLogs";

export function CommunityProfile() {
  const { id } = useParams();
  const user = id ? getCommunityUser(id) : undefined;
  const recordedWorkouts = useClientRecordedTrainings(id ?? "");
  const workouts = useMemo(
    () => (id ? mergeTrainingHistory(buildCommunityWorkouts(id), recordedWorkouts) : []),
    [id, recordedWorkouts]
  );

  if (!user) {
    return (
      <div className="space-y-5">
        <BackButton />
        <Card>
          <CardBody>
            <ErrorState title="Usuario no encontrado" message="Vuelve a la comunidad y elige otro miembro." />
          </CardBody>
        </Card>
      </div>
    );
  }

  const identity = id ? resolveCommunityIdentity(id) : null;

  return (
    <CommunityProfileView
      user={user}
      workouts={workouts}
      avatarKind={identity?.kind}
      avatarId={identity?.id}
    />
  );
}
