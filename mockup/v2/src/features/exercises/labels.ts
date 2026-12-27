import type { CatalogExercise, ExerciseDifficulty } from "../../types";

/** Traducciones al español del catálogo de ejercicios. */

const BODY_PART_ES: Record<string, string> = {
  back: "Espalda",
  cardio: "Cardio",
  chest: "Pecho",
  hips: "Cadera",
  "lower arms": "Antebrazo",
  "lower legs": "Gemelos",
  shoulders: "Hombro",
  "upper arms": "Brazos",
  "upper legs": "Pierna",
  waist: "Core",
};

const EQUIPMENT_ES: Record<string, string> = {
  band: "Banda elástica",
  barbell: "Barra",
  "body weight": "Peso corporal",
  cable: "Polea",
  dumbbell: "Mancuernas",
  "ez barbell": "Barra EZ",
  kettlebell: "Pesa rusa",
  "leverage machine": "Máquina",
  rope: "Cuerda",
  "sled machine": "Trineo",
  "smith machine": "Máquina Smith",
  "stability ball": "Fitball",
  weighted: "Con lastre",
};

const DIFFICULTY_ES: Record<ExerciseDifficulty, string> = {
  beginner: "Principiante",
  intermediate: "Intermedio",
  advanced: "Avanzado",
};

const TARGET_ES: Record<string, string> = {
  abdominals: "Abdominales",
  abductors: "Abductores",
  abs: "Abdominales",
  adductors: "Aductores",
  "anterior deltoid": "Deltoides anterior",
  biceps: "Bíceps",
  calves: "Gemelos",
  "cardiovascular system": "Sistema cardiovascular",
  deltoids: "Deltoides",
  delts: "Deltoides",
  "erector spinae": "Erectores espinales",
  erectors: "Erectores espinales",
  "forearm extensors": "Extensores del antebrazo",
  forearms: "Antebrazo",
  "full body": "Cuerpo completo",
  glutes: "Glúteos",
  "gluteus medius": "Glúteo medio",
  hamstrings: "Isquiosurales",
  "hip flexors": "Flexores de cadera",
  lats: "Dorsales",
  "middle back": "Espalda media",
  "neck flexors": "Flexores del cuello",
  obliques: "Oblicuos",
  pectorals: "Pectoral",
  peroneals: "Peroneos",
  "posterior deltoid": "Deltoides posterior",
  quadriceps: "Cuádriceps",
  quads: "Cuádriceps",
  "rear deltoids": "Deltoides posterior",
  "rectus abdominis": "Recto abdominal",
  rhomboids: "Romboides",
  "spinal erectors": "Erectores espinales",
  spine: "Columna",
  sternocleidomastoid: "Esternocleidomastoideo",
  "thoracic spine": "Columna torácica",
  traps: "Trapecio",
  triceps: "Tríceps",
  "upper back": "Espalda alta",
  "upper pectorals": "Pectoral superior",
};

function cap(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function bodyPartLabel(value: string): string {
  return BODY_PART_ES[value.toLowerCase()] ?? cap(value);
}

export function equipmentLabel(value: string): string {
  if (!value) return "Sin equipamiento";
  return EQUIPMENT_ES[value.toLowerCase()] ?? cap(value);
}

export function difficultyLabel(value: ExerciseDifficulty | string): string {
  return DIFFICULTY_ES[value as ExerciseDifficulty] ?? cap(String(value));
}

export function targetLabel(value: string): string {
  return TARGET_ES[value.toLowerCase()] ?? cap(value);
}

/** Grupo muscular amplio (para el filtro y para las rutinas). */
export function muscleGroupOf(e: CatalogExercise): string {
  const part = e.bodyPart.toLowerCase();
  if (part === "upper arms") {
    const target = e.target.toLowerCase();
    if (target.includes("biceps")) return "Bíceps";
    if (target.includes("triceps")) return "Tríceps";
    return "Brazos";
  }
  return BODY_PART_ES[part] ?? "Otros";
}

/** Orden de dificultad para ordenar de menor a mayor. */
export const DIFFICULTY_ORDER: Record<ExerciseDifficulty, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

/** Orden preferido de los grupos musculares en los filtros. */
export const MUSCLE_ORDER = [
  "Pecho",
  "Espalda",
  "Pierna",
  "Hombro",
  "Bíceps",
  "Tríceps",
  "Brazos",
  "Antebrazo",
  "Cadera",
  "Gemelos",
  "Core",
  "Cardio",
  "Otros",
];
