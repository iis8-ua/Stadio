/**
 * Referencias de los ejercicios de las rutinas de ejemplo: grupo muscular,
 * notas e id en el catálogo. Se usa tanto para enriquecer el historial de
 * entrenamiento como para resolver la nota en las rutinas.
 */
export interface ExerciseRef {
  bodyPart?: string;
  notes?: string;
  catalogId?: string;
}

export const EXERCISE_REFS: Record<string, ExerciseRef> = {
  "Press banca": {
    bodyPart: "Pecho",
    notes: "Última serie al fallo técnico, sin rebotar en el pecho.",
    catalogId: "0025",
  },
  "Press inclinado": { bodyPart: "Pecho", catalogId: "0047" },
  Aperturas: { bodyPart: "Pecho", catalogId: "0308" },
  "Extensión en polea": { bodyPart: "Tríceps", catalogId: "1723" },
  Dominadas: {
    bodyPart: "Espalda",
    notes: "Agarre a la anchura de los hombros y sin balanceo.",
    catalogId: "0651",
  },
  "Remo con barra": { bodyPart: "Espalda", catalogId: "0027" },
  "Jalón al pecho": { bodyPart: "Espalda", catalogId: "0974" },
  "Curl con barra": { bodyPart: "Bíceps", catalogId: "0031" },
  Sentadilla: {
    bodyPart: "Pierna",
    notes: "Bajar hasta romper la paralela y empujar con los talones.",
    catalogId: "1435",
  },
  Prensa: { bodyPart: "Pierna", catalogId: "2611" },
  "Peso muerto rumano": { bodyPart: "Pierna", catalogId: "0116" },
  "Elevación de piernas": { bodyPart: "Core", catalogId: "0474" },
  "Press militar": { bodyPart: "Hombro", catalogId: "0553" },
  Plancha: { bodyPart: "Core", catalogId: "0705" },
  Fondos: { bodyPart: "Tríceps", catalogId: "drv-triceps-dips" },
  "Press francés": {
    bodyPart: "Tríceps",
    catalogId: "0061",
  },
  "Elevaciones laterales": {
    bodyPart: "Hombro",
    catalogId: "0334",
  },
  Martillo: { bodyPart: "Bíceps", catalogId: "0298" },
  "Curl concentrado": {
    bodyPart: "Bíceps",
    catalogId: "0297",
  },
  Crunch: { bodyPart: "Core", catalogId: "drv-crunch-on-bench" },
};
