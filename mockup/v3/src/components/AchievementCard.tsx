import { Badge } from "./Badge";
import type { Achievement } from "../features/community/communityData";

/** Tarjeta de logro/medalla (desbloqueado o pendiente). */
export function AchievementCard({ achievement }: { achievement: Achievement }) {
  const Icon = achievement.icon;
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border p-4 ${
        achievement.unlocked
          ? "border-gray-100 dark:border-white/10"
          : "border-dashed border-gray-200 opacity-70 dark:border-white/15"
      }`}
    >
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
          achievement.unlocked ? "bg-stadio-red text-white" : "bg-stadio-gray-light text-stadio-gray dark:bg-white/10"
        }`}
      >
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-bold text-stadio-black dark:text-white">{achievement.name}</p>
          <Badge variant={achievement.unlocked ? "success" : "neutral"} dot={achievement.unlocked}>
            {achievement.unlocked ? "Conseguido" : "Pendiente"}
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">{achievement.description}</p>
      </div>
    </div>
  );
}
