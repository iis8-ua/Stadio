import { BackButton } from "../../components/BackButton";
import { ClientExerciseLibrary } from "./ClientExerciseLibrary";

export function ClientExercisesPage() {
  return (
    <div className="space-y-5">
      <BackButton />
      <ClientExerciseLibrary />
    </div>
  );
}
