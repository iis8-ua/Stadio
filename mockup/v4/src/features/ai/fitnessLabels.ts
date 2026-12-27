import type {
  FitnessPriority,
  FitnessRecommendationCategory,
} from "./fitnessAnalysis";

export type BadgeVariant = "success" | "warning" | "error" | "info" | "neutral";

export const FITNESS_CATEGORY_LABELS: Record<
  FitnessRecommendationCategory,
  string
> = {
  equipment: "Equipamiento y averías",
  occupancy: "Ocupación y distribución",
  utilization: "Utilización de recursos",
  safety: "Seguridad",
  maintenance: "Mantenimiento preventivo",
};

export function categoryVariant(
  category: FitnessRecommendationCategory
): BadgeVariant {
  if (category === "safety") return "error";
  if (category === "maintenance") return "warning";
  if (category === "occupancy") return "info";
  return "neutral";
}

export function priorityVariant(priority: FitnessPriority): BadgeVariant {
  if (priority === "high") return "error";
  if (priority === "medium") return "warning";
  return "neutral";
}

export function priorityLabel(priority: FitnessPriority): string {
  if (priority === "high") return "Alta";
  if (priority === "medium") return "Media";
  return "Baja";
}
