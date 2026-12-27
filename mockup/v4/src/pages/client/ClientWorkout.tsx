import { useNavigate } from "react-router-dom";
import { WorkoutRunner } from "../../components/WorkoutRunner";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useClientMembership } from "../../features/membership/membershipStore";
import { getEffectiveActiveRoutine } from "../../features/routines/activeRoutine";

export function ClientWorkout() {
  const navigate = useNavigate();
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);
  const routine = getEffectiveActiveRoutine();

  return (
    <WorkoutRunner
      routine={routine}
      mode="client"
      clientId={client.id}
      clientName={client.name}
      isPtClient={membership.addons.includes("pt")}
      onExit={() => navigate("/client/training")}
    />
  );
}
