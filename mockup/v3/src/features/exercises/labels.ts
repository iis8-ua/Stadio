import type { CatalogExercise, ExerciseDifficulty } from "../../types";

/** Traducciones al español del catálogo de ejercicios. */

const BODY_PART_ES: Record<string, string> = {
  back: "Espalda",
  cardio: "Cardio",
  chest: "Pecho",
  hips: "Cadera",
  "lower arms": "Antebrazo",
  "lower legs": "Gemelos",
  neck: "Cuello",
  shoulders: "Hombro",
  "upper arms": "Brazos",
  "upper legs": "Pierna",
  waist: "Core",
};

const EQUIPMENT_ES: Record<string, string> = {
  "ab wheel": "Rueda abdominal",
  assisted: "Asistido",
  band: "Banda elástica",
  barbell: "Barra",
  "body weight": "Peso corporal",
  bodyweight: "Peso corporal",
  "bosu ball": "Bosu",
  cable: "Polea",
  dumbbell: "Mancuernas",
  "elliptical machine": "Elíptica",
  "ez bar": "Barra EZ",
  "ez barbell": "Barra EZ",
  hammer: "Martillo",
  kettlebell: "Pesa rusa",
  "leverage machine": "Máquina",
  "medicine ball": "Balón medicinal",
  "olympic barbell": "Barra olímpica",
  "resistance band": "Banda elástica",
  roller: "Rodillo",
  rope: "Cuerda",
  "ski ergometer": "Máquina de esquí",
  "sled machine": "Trineo",
  "smith machine": "Máquina Smith",
  "stability ball": "Fitball",
  "stationary bike": "Bicicleta estática",
  "stepmill machine": "Máquina de escalones",
  "suspension trainer": "Entrenador de suspensión",
  "tennis ball": "Pelota de tenis",
  tire: "Neumático",
  towel: "Toalla",
  "trap bar": "Barra hexagonal",
  "upper body ergometer": "Ergómetro de brazos",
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
  "achilles tendon": "Tendón de Aquiles",
  adductors: "Aductores",
  anconeus: "Ancóneo",
  "ankle stabilizers": "Estabilizadores del tobillo",
  ankles: "Tobillos",
  "anterior deltoid": "Deltoides anterior",
  "anterior deltoids": "Deltoides anterior",
  back: "Espalda",
  biceps: "Bíceps",
  "biceps brachii": "Bíceps braquial",
  brachialis: "Braquial",
  brachioradialis: "Braquiorradial",
  calves: "Gemelos",
  "cardiovascular system": "Sistema cardiovascular",
  chest: "Pecho",
  core: "Core",
  "core stabilizers": "Estabilizadores del core",
  deltoids: "Deltoides",
  delts: "Deltoides",
  "erector spinae": "Erectores espinales",
  erectors: "Erectores espinales",
  feet: "Pies",
  "flexor carpi radialis": "Flexor radial del carpo",
  "flexor carpi ulnaris": "Flexor cubital del carpo",
  "forearm extensors": "Extensores del antebrazo",
  forearms: "Antebrazo",
  "full body": "Cuerpo completo",
  gastrocnemius: "Gastrocnemio",
  glutes: "Glúteos",
  "gluteus maximus": "Glúteo mayor",
  "gluteus medius": "Glúteo medio",
  "gluteus minimus": "Glúteo menor",
  "grip muscles": "Músculos de agarre",
  groin: "Ingle",
  hamstrings: "Isquiosurales",
  hands: "Manos",
  "hip abductors": "Abductores de cadera",
  "hip flexors": "Flexores de cadera",
  iliopsoas: "Iliopsoas",
  infraspinatus: "Infraespinoso",
  intercostals: "Intercostales",
  "latissimus dorsi": "Dorsal ancho",
  lats: "Dorsales",
  "levator scapulae": "Elevador de la escápula",
  "lower abs": "Abdominales inferiores",
  "lower abdominals": "Abdominales inferiores",
  "lower back": "Espalda baja",
  "lower trapezius": "Trapecio inferior",
  "middle back": "Espalda media",
  "middle trapezius": "Trapecio medio",
  "neck flexors": "Flexores del cuello",
  obliques: "Oblicuos",
  pectorals: "Pectoral",
  "pectoralis major": "Pectoral mayor",
  peroneals: "Peroneos",
  piriformis: "Piriforme",
  "posterior deltoid": "Deltoides posterior",
  "posterior deltoids": "Deltoides posterior",
  "quadratus lumborum": "Cuadrado lumbar",
  quadriceps: "Cuádriceps",
  quads: "Cuádriceps",
  "rear deltoids": "Deltoides posterior",
  "rectus abdominis": "Recto abdominal",
  "rectus femoris": "Recto femoral",
  rhoboids: "Romboides",
  rhomboids: "Romboides",
  "rotator cuff": "Manguito rotador",
  scalenes: "Escalenos",
  "serratus anterior": "Serrato anterior",
  shoulders: "Hombros",
  soleus: "Sóleo",
  "spinal erectors": "Erectores espinales",
  spine: "Columna",
  sternocleidomastoid: "Esternocleidomastoideo",
  "tensor fasciae latae": "Tensor de la fascia lata",
  "teres major": "Redondo mayor",
  "thoracic spine": "Columna torácica",
  "tibialis anterior": "Tibial anterior",
  "tibialis posterior": "Tibial posterior",
  "transverse abdominis": "Transverso del abdomen",
  trapezius: "Trapecio",
  traps: "Trapecio",
  triceps: "Tríceps",
  "triceps brachii": "Tríceps braquial",
  "upper back": "Espalda alta",
  "upper chest": "Pecho superior",
  "upper pectorals": "Pectoral superior",
  "upper trapezius": "Trapecio superior",
  "varies by machine": "Según la máquina",
  "varies by machine (legs, glutes, arms)": "Según la máquina (piernas, glúteos, brazos)",
  "varies by movement": "Según el movimiento",
  "vastus medialis": "Vasto medial",
  "wrist extensors": "Extensores de muñeca",
  "wrist flexors": "Flexores de muñeca",
  wrists: "Muñecas",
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
  "Cuello",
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
