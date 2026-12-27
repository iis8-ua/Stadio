import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Badge } from "../Badge";
import type { FitnessRecommendation } from "../../features/ai/fitnessAnalysis";
import {
  FITNESS_CATEGORY_LABELS,
  categoryVariant,
  priorityLabel,
  priorityVariant,
} from "../../features/ai/fitnessLabels";

interface FitnessRecommendationCardProps {
  recommendation: FitnessRecommendation;
  compact?: boolean;
}

export function FitnessRecommendationCard({
  recommendation,
  compact = false,
}: FitnessRecommendationCardProps) {
  return (
    <article
      className={`rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-white/5 ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={categoryVariant(recommendation.category)}>
            {FITNESS_CATEGORY_LABELS[recommendation.category]}
          </Badge>
          <Badge variant={priorityVariant(recommendation.priority)} dot>
            {priorityLabel(recommendation.priority)}
          </Badge>
        </div>
      </div>

      <h3 className="mt-2 text-sm font-extrabold leading-snug text-stadio-black dark:text-white">
        {recommendation.title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/60">
        {recommendation.problem}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-stadio-gray-dark dark:text-white/70">
        <span className="font-bold text-stadio-black dark:text-white">
          Recomendación:
        </span>{" "}
        {recommendation.recommendation}
      </p>

      <div className="mt-3 rounded-xl border border-gray-100 bg-stadio-gray-light/60 p-2.5 dark:border-white/10 dark:bg-white/5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
          Evidencias calculadas
        </p>
        <ul className="mt-1.5 space-y-1">
          {recommendation.evidence.map((evidence, index) => (
            <li
              key={`${recommendation.id}-${index}`}
              className="flex items-start gap-1.5 text-[11px] leading-relaxed text-stadio-gray-dark dark:text-white/60"
            >
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-stadio-red" />
              {evidence}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-stadio-gray dark:text-white/40">
          {recommendation.period
            ? `Periodo: ${recommendation.period}`
            : "Datos disponibles"}
        </p>
        {recommendation.action && (
          <Link
            to={recommendation.action.to}
            className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
          >
            {recommendation.action.label} <ChevronRight size={13} />
          </Link>
        )}
      </div>
    </article>
  );
}
