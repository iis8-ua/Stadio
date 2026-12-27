import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Heart, Plus } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { BackButton } from "../../components/BackButton";
import { ErrorState } from "../../components/EmptyState";
import { ExerciseCard } from "../../components/ExerciseCard";
import { ExerciseDetailBody } from "../../components/ExerciseDetailBody";
import { AddExerciseToRoutineModal } from "../../components/AddExerciseToRoutineModal";
import { useCatalog } from "../../features/exercises/exerciseApi";
import { alternativesFor } from "../../features/exercises/catalog";
import { toggleFavorite, useFavorites } from "../../features/exercises/favorites";

export function ClientExerciseDetail({
  basePath = "/client/exercises",
  showAddToRoutine = true,
}: {
  basePath?: string;
  showAddToRoutine?: boolean;
}) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { exercises, loading } = useCatalog();
  const favorites = useFavorites();
  const [addOpen, setAddOpen] = useState(false);

  const exercise = exercises.find((e) => e.id === id) ?? null;

  const alternatives = useMemo(
    () => (exercise ? alternativesFor(exercises, exercise, 4) : []),
    [exercises, exercise]
  );

  if (loading) {
    return (
      <div className="space-y-5">
        <BackButton />
        <div className="h-72 animate-pulse rounded-2xl bg-stadio-gray-light dark:bg-white/5" />
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="space-y-5">
        <BackButton />
        <Card>
          <CardBody>
            <ErrorState
              title="Ejercicio no encontrado"
              message="Vuelve a la biblioteca y elige otro ejercicio."
            />
          </CardBody>
        </Card>
      </div>
    );
  }

  const fav = favorites.includes(exercise.id);

  return (
    <div className="space-y-5">
      <BackButton />

      <ExerciseDetailBody
        exercise={exercise}
        action={
          <>
            <Button variant={fav ? "secondary" : "outline"} onClick={() => toggleFavorite(exercise.id)}>
              <Heart size={16} fill={fav ? "currentColor" : "none"} />
              {fav ? "En favoritos" : "Añadir a favoritos"}
            </Button>
            {showAddToRoutine && (
              <Button onClick={() => setAddOpen(true)}>
                <Plus size={16} /> AÑADIR A RUTINA
              </Button>
            )}
          </>
        }
      />

      {alternatives.length > 0 && (
        <div>
          <h2 className="mb-3 text-lg font-extrabold text-stadio-black dark:text-white">
            Alternativas para sustituir
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {alternatives.map((a) => (
              <ExerciseCard
                key={a.id}
                exercise={a}
                favorite={favorites.includes(a.id)}
                onToggleFavorite={toggleFavorite}
                onOpen={(exId) => navigate(`${basePath}/${exId}`)}
              />
            ))}
          </div>
        </div>
      )}

      {showAddToRoutine && (
        <AddExerciseToRoutineModal open={addOpen} exercise={exercise} onClose={() => setAddOpen(false)} />
      )}
    </div>
  );
}
