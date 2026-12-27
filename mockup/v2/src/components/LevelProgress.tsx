import { Zap } from "lucide-react";
import { Card, CardBody } from "./Card";
import { getLevelInfo } from "../features/community/communityLevels";

/** Barra de progreso del nivel a partir de los puntos acumulados. */
export function LevelProgress({ points, label = "Progreso de nivel" }: { points: number; label?: string }) {
  const { level, name, current, need, pct } = getLevelInfo(points);

  return (
    <Card>
      <CardBody className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-sm font-extrabold text-stadio-black dark:text-white">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
              <Zap size={16} />
            </span>
            Nivel {level} · {name}
          </span>
          <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
            {current} / {need} pts
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
          <div className="h-full rounded-full bg-stadio-red" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-xs text-stadio-gray dark:text-white/50">
          {label} · te faltan {need - current} puntos para el nivel {level + 1}
        </p>
      </CardBody>
    </Card>
  );
}
