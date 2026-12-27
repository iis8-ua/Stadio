import { useNavigate, useParams } from "react-router-dom";
import { BackButton } from "../../components/BackButton";
import { Card, CardBody } from "../../components/Card";
import { ErrorState } from "../../components/EmptyState";
import { WorkoutRunner } from "../../components/WorkoutRunner";
import { useAuth } from "../../features/auth/authContext";
import { useClients } from "../../features/clients/clientsStore";
import { useClientMembership } from "../../features/membership/membershipStore";
import { getAssignedTrainerId } from "../../features/trainer/personalTrainer";
import { getRoutineForDate } from "../../features/routines/routineAssignments";
import { getTrainerRoutine } from "../../features/routines/trainerRoutines";
import { findEmployeeById } from "../../data/employees";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { toLocalDateKey } from "../../utils/date";

export function TrainerWorkoutSessionPage() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const { trainerEmployeeId } = useAuth();
  const clients = useClients();
  const membership = useClientMembership(clientId ?? "");
  const trainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainer = findEmployeeById(trainerId);
  const client = clients.find((item) => item.id === clientId);

  const back = () => navigate(`/trainer/clients/${clientId}`);

  if (!client) return <ErrorState title="Cliente no encontrado" />;
  if (!membership.addons.includes("pt")) {
    return (
      <ErrorState
        title="Cliente sin Personal Trainer"
        message="Solo los clientes con el complemento PT pueden tener entrenamientos registrados por su entrenador."
      />
    );
  }
  if (getAssignedTrainerId(client.id) !== trainerId) {
    return (
      <ErrorState
        title="Cliente no asignado"
        message="Solo el entrenador personal asignado puede registrar entrenamientos de este cliente."
      />
    );
  }

  const today = toLocalDateKey(new Date());
  const todayEntry = getRoutineForDate(client.id, today);
  const routine = todayEntry ? getTrainerRoutine(todayEntry.routineId) : undefined;

  if (!todayEntry || !routine) {
    return (
      <div className="space-y-5">
        <BackButton label="Volver al cliente" />
        <Card>
          <CardBody>
            <ErrorState
              title={
                todayEntry
                  ? "La rutina de hoy ya no está disponible"
                  : "Sin rutina asignada para hoy"
              }
              message={
                todayEntry
                  ? "Asigna otra rutina para hoy en el calendario de rutinas del cliente."
                  : "Asigna una rutina para hoy en el calendario de rutinas del cliente antes de iniciar el entrenamiento."
              }
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <WorkoutRunner
      key={`${routine.id}-${today}`}
      routine={routine}
      mode="trainer"
      clientId={client.id}
      clientName={client.name}
      trainerId={trainerId}
      trainerName={trainer?.name ?? "Entrenador personal"}
      onExit={back}
    />
  );
}
