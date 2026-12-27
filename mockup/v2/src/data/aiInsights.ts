import type { AIInsight } from "../types";

export const clientAIInsights: AIInsight[] = [
  {
    id: "ai1",
    title: "Progreso destacado",
    description: "Tu press banca ha mejorado un 8% durante las últimas 6 semanas.",
    data: "Press banca: 80 → 90 kg",
    recommendation: "Continúa con el incremento progresivo de cargas.",
    type: "positive",
  },
  {
    id: "ai2",
    title: "Frecuencia constante",
    description: "Entrenas 4 días por semana de forma consistente las últimas 4 semanas.",
    data: "Adherencia: 92%",
    recommendation: "Mantén este ritmo para consolidar tus resultados.",
    type: "positive",
  },
  {
    id: "ai3",
    title: "Cargas estancadas",
    description: "Has mantenido la misma carga en algunos ejercicios durante 3 semanas.",
    data: "Press inclinado y aperturas",
    recommendation: "Podrías aumentar ligeramente la carga en press banca y sus variantes.",
    type: "warning",
  },
  {
    id: "ai4",
    title: "Margen de esfuerzo",
    description: "Tu RPE medio (7,5) indica que todavía tienes margen de esfuerzo.",
    data: "RPE medio: 7,5",
    recommendation:
      "Considera aumentar el esfuerzo percibido en las series principales a un RPE 8.",
    type: "info",
  },
  {
    id: "ai5",
    title: "Descanso óptimo",
    description:
      "En series pesadas el descanso medio de 90s podría ser insuficiente para máxima recuperación.",
    data: "Descanso medio: 90s",
    recommendation: "Considera aumentar el descanso a 120s en series pesadas.",
    type: "warning",
  },
];
