import { Dumbbell, Heart } from "lucide-react";
import { Badge } from "./Badge";
import type { CatalogExercise } from "../types";
import { difficultyLabel, equipmentLabel, targetLabel } from "../features/exercises/labels";

interface ExerciseCardProps {
  exercise: CatalogExercise;
  favorite: boolean;
  onToggleFavorite?: (id: string) => void;
  onOpen: (id: string) => void;
}

export function ExerciseCard({ exercise, favorite, onToggleFavorite, onOpen }: ExerciseCardProps) {
  const thumb = exercise.gif;

  return (
    <div className="relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5">
      <button
        type="button"
        onClick={() => onOpen(exercise.id)}
        className="block aspect-[4/3] w-full overflow-hidden bg-stadio-gray-light dark:bg-white/10"
        aria-label={`Ver ficha de ${exercise.name}`}
      >
        {thumb ? (
          <img
            src={thumb}
            alt={exercise.name}
            loading="lazy"
            className={`h-full w-full transition-transform duration-200 hover:scale-105 ${
              exercise.gif ? "bg-white object-contain dark:bg-stadio-black" : "object-cover"
            }`}
          />
        ) : (
          <span className="grid h-full w-full place-items-center text-stadio-gray dark:text-white/40">
            <Dumbbell size={28} />
          </span>
        )}
      </button>

      {onToggleFavorite && (
        <button
          type="button"
          onClick={() => onToggleFavorite(exercise.id)}
          aria-label={favorite ? "Quitar de favoritos" : "Añadir a favoritos"}
          aria-pressed={favorite}
          className={`absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full shadow-sm backdrop-blur transition-colors ${
            favorite
              ? "bg-stadio-red text-white"
              : "bg-white/85 text-stadio-gray-dark hover:text-stadio-red dark:bg-black/50 dark:text-white/80"
          }`}
        >
          <Heart size={16} fill={favorite ? "currentColor" : "none"} />
        </button>
      )}

      <button
        type="button"
        onClick={() => onOpen(exercise.id)}
        className="flex flex-1 flex-col items-start gap-2 p-3 text-left"
      >
        <p className="line-clamp-2 text-sm font-bold text-stadio-black dark:text-white">{exercise.name}</p>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="neutral">{targetLabel(exercise.target)}</Badge>
          <Badge variant="info">{difficultyLabel(exercise.difficulty)}</Badge>
        </div>
        <p className="mt-auto flex items-center gap-1.5 text-xs text-stadio-gray dark:text-white/50">
          <Dumbbell size={13} /> {equipmentLabel(exercise.equipment)}
        </p>
      </button>
    </div>
  );
}
