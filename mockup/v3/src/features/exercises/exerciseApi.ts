import type { CatalogExercise } from "../../types";
import { exerciseCatalog } from "../../data/exerciseCatalog";

/**
 * Catálogo de ejercicios local y fijo.
 *
 * Los datos ya no se piden a ninguna API: se usa directamente el catálogo
 * generado en `src/data/exerciseCatalog.ts` a partir de `data/exercises.en.json`
 * y la memoria de traducción local `data/translations.es.json`.
 */
export function loadCatalog(): Promise<CatalogExercise[]> {
  return Promise.resolve(exerciseCatalog);
}

/** Catálogo local de forma síncrona (para consumidores que no pueden ser async). */
export function getLocalCatalog(): CatalogExercise[] {
  return exerciseCatalog;
}

export interface CatalogState {
  exercises: CatalogExercise[];
  loading: boolean;
  source: "api" | "local";
}

/** Hook de React que expone el catálogo local sin hacer peticiones de red. */
export function useCatalog(): CatalogState {
  return {
    exercises: exerciseCatalog,
    loading: false,
    source: "local",
  };
}
