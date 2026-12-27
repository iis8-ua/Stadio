import { useParams } from "react-router-dom";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { BackButton } from "../../components/BackButton";
import { ClientWorkoutDetail } from "../../components/ClientWorkoutHistory";
import { ErrorState } from "../../components/EmptyState";
import { clients } from "../../data/users";
import { getTrainingById } from "../../features/training/trainingHistory";

export function TrainerClientSessionDetail() {
  const { clientId, id } = useParams();
  const session = id ? getTrainingById(id) : undefined;
  const client = clients.find((item) => item.id === clientId);

  if (!session) return <ErrorState title="Sesión no encontrada" />;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <BackButton />

      <Card>
        <CardHeader
          title="ENTRENAMIENTO FINALIZADO"
          subtitle={
            client
              ? `${client.name} · ${session.routine}`
              : "Detalle del entrenamiento del cliente"
          }
        />
        <CardBody>
          <ClientWorkoutDetail
            workout={session}
            exerciseBasePath="/trainer/exercises"
          />
        </CardBody>
      </Card>
    </div>
  );
}
