/**
 * Referencias de los ejercicios de las rutinas de ejemplo: grupo muscular,
 * foto (miniatura), notas e id en el catálogo. Se usa tanto para enriquecer el
 * historial de entrenamiento como para resolver la foto/nota en las rutinas.
 */
export interface ExerciseRef {
  bodyPart?: string;
  image?: string;
  notes?: string;
  catalogId?: string;
}

const POSTER_BASE = "https://pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev/exercise-posters/male";

export const EXERCISE_REFS: Record<string, ExerciseRef> = {
  "Press banca": {
    bodyPart: "Pecho",
    image: `${POSTER_BASE}/barbell-bench-press.jpg`,
    notes: "Última serie al fallo técnico, sin rebotar en el pecho.",
    catalogId: "0025",
  },
  "Press inclinado": { bodyPart: "Pecho", image: `${POSTER_BASE}/barbell-incline-bench-press.jpg`, catalogId: "0047" },
  "Aperturas": { bodyPart: "Pecho", image: `${POSTER_BASE}/dumbbell-fly.jpg`, catalogId: "0308" },
  "Extensión en polea": { bodyPart: "Tríceps", image: `${POSTER_BASE}/cable-triceps-pushdown.jpg`, catalogId: "1723" },
  "Dominadas": {
    bodyPart: "Espalda",
    image: `${POSTER_BASE}/pull-up-shoulder-grip.jpg`,
    notes: "Agarre a la anchura de los hombros y sin balanceo.",
    catalogId: "0651",
  },
  "Remo con barra": { bodyPart: "Espalda", image: `${POSTER_BASE}/barbell-underhand-bent-over-row.jpg`, catalogId: "0027" },
  "Jalón al pecho": { bodyPart: "Espalda", image: `${POSTER_BASE}/cable-close-grip-front-lat-pulldown.jpg`, catalogId: "0974" },
  "Curl con barra": { bodyPart: "Bíceps", image: `${POSTER_BASE}/barbell-curl.jpg`, catalogId: "0031" },
  "Sentadilla": {
    bodyPart: "Pierna",
    image: `${POSTER_BASE}/classic-barbell-squat.jpg`,
    notes: "Bajar hasta romper la paralela y empujar con los talones.",
    catalogId: "1435",
  },
  "Prensa": { bodyPart: "Pierna", image: `${POSTER_BASE}/lever-horizontal-leg-press.jpg`, catalogId: "2611" },
  "Peso muerto rumano": { bodyPart: "Pierna", image: `${POSTER_BASE}/barbell-straight-leg-deadlift.jpg`, catalogId: "0116" },
  "Elevación de piernas": { bodyPart: "Core", image: `${POSTER_BASE}/hanging-straight-leg-raise.jpg`, catalogId: "0474" },
  "Press militar": { bodyPart: "Hombro", image: `${POSTER_BASE}/military-press.jpg`, catalogId: "0553" },
  "Plancha": { bodyPart: "Core", image: `${POSTER_BASE}/side-bridge-side-plank.jpg`, catalogId: "0705" },
  "Fondos": { bodyPart: "Tríceps", image: `${POSTER_BASE}/triceps-dips.jpg`, catalogId: "drv-triceps-dips" },
  "Press francés": {
    bodyPart: "Tríceps",
    image: `${POSTER_BASE}/ez-barbell-lying-triceps-extension.jpg`,
    catalogId: "0061",
  },
  "Elevaciones laterales": {
    bodyPart: "Hombro",
    image: `${POSTER_BASE}/dumbbell-lateral-raise.jpg`,
    catalogId: "0334",
  },
  "Martillo": { bodyPart: "Bíceps", image: `${POSTER_BASE}/dumbbell-cross-body-hammer-curl.jpg`, catalogId: "0298" },
  "Curl concentrado": {
    bodyPart: "Bíceps",
    image: `${POSTER_BASE}/dumbbell-concentration-curl.jpg`,
    catalogId: "0297",
  },
  "Crunch": { bodyPart: "Core", image: `${POSTER_BASE}/crunch-on-bench.jpg`, catalogId: "drv-crunch-on-bench" },
};
