import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { Card, CardBody } from "../../components/Card";
import { BackButton } from "../../components/BackButton";
import { ErrorState } from "../../components/EmptyState";
import { CommunityProfileView } from "../../components/community/CommunityProfileView";
import { getCommunityUser } from "../../features/community/communityData";
import { buildCommunityWorkouts } from "../../features/community/communityTraining";

export function CommunityProfile() {
  const { id } = useParams();
  const user = id ? getCommunityUser(id) : undefined;
  const workouts = useMemo(() => (id ? buildCommunityWorkouts(id) : []), [id]);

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

  return <CommunityProfileView user={user} workouts={workouts} />;
}
