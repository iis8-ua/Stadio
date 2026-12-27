import type { SportType } from "../../types";
import {
  applyQuestionnaireResult,
  type PlayerSportProfile,
} from "./sportsProfile";

export interface QuestionnaireOption {
  label: string;
  value: number;
}

export interface QuestionnaireQuestion {
  id: string;
  question: string;
  options: QuestionnaireOption[];
}

/** Cuestionario inicial para estimar el nivel de un jugador. */
export const SPORTS_QUESTIONNAIRE: QuestionnaireQuestion[] = [
  {
    id: "experience",
    question: "¿Cuánto tiempo llevas jugando?",
    options: [
      { label: "Nunca he jugado", value: 0 },
      { label: "Menos de 1 año", value: 1 },
      { label: "Entre 1 y 3 años", value: 2 },
      { label: "Más de 3 años", value: 3 },
    ],
  },
  {
    id: "frequency",
    question: "¿Con qué frecuencia juegas?",
    options: [
      { label: "Casi nunca", value: 0 },
      { label: "Una vez por semana", value: 1 },
      { label: "2 o 3 veces por semana", value: 2 },
      { label: "4 o más veces por semana", value: 3 },
    ],
  },
  {
    id: "technique",
    question: "¿Cómo describes tu nivel técnico?",
    options: [
      { label: "Estoy aprendiendo lo básico", value: 0 },
      { label: "Mantengo rallies cómodos", value: 1 },
      { label: "Controlo golpes y posiciones", value: 2 },
      { label: "Juego con estrategia y variedad", value: 3 },
    ],
  },
  {
    id: "competition",
    question: "¿Compites habitualmente?",
    options: [
      { label: "No compito", value: 0 },
      { label: "Partidos amistosos", value: 1 },
      { label: "Ligas o torneos locales", value: 2 },
      { label: "Competición federada", value: 3 },
    ],
  },
];

export function calculateQuestionnaireRating(answers: Record<string, number>): number {
  const total = SPORTS_QUESTIONNAIRE.reduce((sum, question) => {
    const value = answers[question.id];
    if (typeof value !== "number" || !Number.isFinite(value)) return sum;
    return sum + Math.max(0, Math.min(3, value));
  }, 0);
  // Suma 0–12 → nivel orientativo 0,50–3,50. Después el entrenador lo ajusta.
  return Math.round((0.5 + total * 0.25) * 100) / 100;
}

export function applySportsQuestionnaire(
  clientId: string,
  sport: SportType,
  answers: Record<string, number>
): PlayerSportProfile {
  const rating = calculateQuestionnaireRating(answers);
  return applyQuestionnaireResult(clientId, sport, rating);
}
