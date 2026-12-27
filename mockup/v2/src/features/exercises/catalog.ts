import type { CatalogExercise, Exercise } from "../../types";
import { equipmentLabel, muscleGroupOf } from "./labels";

/** Instrucciones como texto (pasos numerados si existen; si no, el texto completo). */
export function instructionsText(e: CatalogExercise): string | undefined {
  if (e.steps && e.steps.length > 0) {
    return e.steps.map((s, i) => `${i + 1}. ${s}`).join("\n\n");
  }
  return e.instructions;
}

/** Convierte un ejercicio del catálogo al modelo usado por las rutinas. */
export function toExercise(e: CatalogExercise): Exercise {
  return {
    id: e.id,
    name: e.name,
    muscle: muscleGroupOf(e),
    description: e.shortDescription,
    instructions: instructionsText(e),
    equipment: e.equipment ? equipmentLabel(e.equipment) : undefined,
    image: e.thumbnails?.male ?? e.thumbnails?.female,
  };
}

/**
 * Alternativas para sustituir un ejercicio: mismo grupo corporal, priorizando
 * el mismo músculo objetivo y el mismo equipamiento (la API no trae alternativas).
 */
export function alternativesFor(
  all: CatalogExercise[],
  target: CatalogExercise,
  max = 6
): CatalogExercise[] {
  return all
    .filter((e) => e.id !== target.id && e.bodyPart === target.bodyPart)
    .map((e) => {
      let score = 0;
      if (e.target === target.target) score += 2;
      if (e.equipment === target.equipment) score += 1;
      return { e, score };
    })
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, max)
    .map((x) => x.e);
}
