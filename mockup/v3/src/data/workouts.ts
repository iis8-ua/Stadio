import type { Exercise, ExerciseSet, RoutineExercise, Workout } from "../types";

/**
 * Ejercicios de ejemplo usados por las rutinas de demostración de este fichero.
 * El catálogo real de ejercicios vive en la biblioteca (features/exercises).
 */
const demoExercises: Exercise[] = [
  { id: "0025", name: "Press de banca con barra", muscle: "Pecho", description: "Empuje horizontal con barra sobre banco plano." },
  { id: "0047", name: "Press de banca inclinado con barra", muscle: "Pecho", description: "Empuje con barra en banco inclinado (porción superior del pecho)." },
  { id: "0308", name: "Mosca con mancuernas", muscle: "Pecho", description: "Aducción de brazos con mancuernas." },
  { id: "drv-triceps-dips", name: "Inmersiones de tríceps", muscle: "Tríceps", description: "Extensión de codo en paralelas o banco." },
  { id: "1723", name: "Flexión de tríceps con cable", muscle: "Tríceps", description: "Extensión de codo en polea alta." },
  { id: "0061", name: "Extensión de tríceps acostado con barra EZ", muscle: "Tríceps", description: "Extensión de codo tumbado con barra EZ." },
  { id: "0651", name: "Pull-up a la altura de los hombros", muscle: "Espalda", description: "Tracción vertical en barra fija." },
  { id: "0027", name: "Remo inclinado con barra hacia abajo", muscle: "Espalda", description: "Tracción horizontal con barra." },
  { id: "0974", name: "Jalón lateral con agarre cerrado y cable", muscle: "Espalda", description: "Tracción vertical en polea." },
  { id: "1435", name: "Sentadilla trasera con barra", muscle: "Pierna", description: "Flexión de rodillas con barra, ejercicio básico de pierna." },
  { id: "2611", name: "Press de piernas horizontal con palanca", muscle: "Pierna", description: "Empuje de piernas en máquina guiada." },
  { id: "0116", name: "Peso muerto con pierna recta con barra", muscle: "Pierna", description: "Bisagra de cadera con barra (isquios y glúteo)." },
  { id: "0553", name: "Prensa militar", muscle: "Hombro", description: "Empuje vertical con barra." },
  { id: "0334", name: "Elevación lateral con mancuernas", muscle: "Hombro", description: "Abducción de hombro con mancuernas." },
  { id: "0031", name: "Curl con barra", muscle: "Bíceps", description: "Flexión de codo con barra." },
  { id: "0298", name: "Curl de martillo con cuerpo cruzado y mancuernas", muscle: "Bíceps", description: "Curl neutro con mancuernas." },
  { id: "0297", name: "Curl de concentración con mancuernas", muscle: "Bíceps", description: "Curl de bíceps apoyado en banco." },
  { id: "0705", name: "Plancha lateral", muscle: "Core", description: "Isométrico de core sobre un lado." },
  { id: "drv-crunch-on-bench", name: "Abdominales en banco", muscle: "Core", description: "Flexión de tronco para abdominales." },
  { id: "0474", name: "Elevación de pierna recta colgante", muscle: "Core", description: "Elevación de piernas colgado." },
];

let setSeq = 0;

function sets(count: number, reps: string, rest: string): ExerciseSet[] {
  return Array.from({ length: count }, () => ({
    id: `set-${++setSeq}`,
    weight: "",
    reps,
    rest,
    rir: "",
    rpe: "",
  }));
}

/** Entrada de un ejercicio dentro de una rutina (con sus series individuales). */
function rx(exercise: Exercise, count: number, reps: string, rest: string): RoutineExercise {
  return {
    id: exercise.id,
    exerciseId: exercise.id,
    name: exercise.name,
    muscle: exercise.muscle,
    sets: sets(count, reps, rest),
  };
}

export const workouts: Workout[] = [
  {
    id: "w1",
    name: "Pecho + Tríceps",
    goal: "Hipertrofia",
    frequency: "2 días/semana",
    exercises: [rx(demoExercises[0], 4, "8", "120"), rx(demoExercises[1], 3, "8", "90"), rx(demoExercises[2], 3, "10", "60"), rx(demoExercises[4], 3, "12", "60"), rx(demoExercises[5], 3, "10", "90")],
  },
  {
    id: "w2",
    name: "Espalda + Bíceps",
    goal: "Hipertrofia",
    frequency: "2 días/semana",
    exercises: [rx(demoExercises[6], 4, "8", "120"), rx(demoExercises[7], 4, "8", "90"), rx(demoExercises[8], 3, "10", "90"), rx(demoExercises[14], 3, "10", "60"), rx(demoExercises[16], 3, "10", "60")],
  },
  {
    id: "w3",
    name: "Pierna + Core",
    goal: "Fuerza",
    frequency: "2 días/semana",
    exercises: [rx(demoExercises[9], 4, "8", "150"), rx(demoExercises[10], 4, "10", "120"), rx(demoExercises[11], 3, "8", "120"), rx(demoExercises[18], 3, "20", "45"), rx(demoExercises[19], 3, "15", "60")],
  },
  {
    id: "w4",
    name: "Push Pull Legs",
    goal: "Hipertrofia",
    frequency: "6 días/semana",
    exercises: [rx(demoExercises[0], 4, "8", "120"), rx(demoExercises[6], 4, "8", "120"), rx(demoExercises[9], 4, "8", "150"), rx(demoExercises[13], 3, "12", "60"), rx(demoExercises[14], 3, "12", "60"), rx(demoExercises[18], 3, "20", "45")],
  },
  {
    id: "w5",
    name: "Full Body",
    goal: "Pérdida de grasa",
    frequency: "3 días/semana",
    exercises: [rx(demoExercises[9], 4, "8", "150"), rx(demoExercises[0], 4, "8", "120"), rx(demoExercises[7], 3, "8", "90"), rx(demoExercises[13], 3, "12", "60"), rx(demoExercises[18], 3, "20", "45")],
  },
  {
    id: "w6",
    name: "Fuerza 5x5",
    goal: "Fuerza",
    frequency: "5 días/semana",
    exercises: [rx(demoExercises[0], 5, "5", "150"), rx(demoExercises[9], 5, "5", "180"), rx(demoExercises[11], 5, "5", "150"), rx(demoExercises[9], 5, "5", "180"), rx(demoExercises[0], 5, "5", "150")],
  },
];

export const currentWorkout: Workout = workouts[0];
