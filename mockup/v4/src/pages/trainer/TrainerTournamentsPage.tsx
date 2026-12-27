import { TournamentsManager } from "../../components/sports/TournamentsManager";
import { findEmployeeById } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import type { SportType } from "../../types";

export function TrainerTournamentsPage() {
  const { trainerEmployeeId } = useAuth();
  const employee = findEmployeeById(trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID);
  const sports = ((employee?.sports ?? []) as SportType[]).filter(
    (sport) => sport === "padel" || sport === "tennis"
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Torneos
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Consulta los torneos de tus deportes, genera el cuadro de eliminatorias y registra
          los resultados de cada partido.
        </p>
      </div>
      <TournamentsManager
        sports={sports}
        role="trainer"
        employeeId={trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID}
        employeeName={employee?.name ?? "Entrenador"}
        manageTournaments={false}
      />
    </div>
  );
}
