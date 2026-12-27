import { useState } from "react";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Card, CardBody } from "../Card";
import { Badge } from "../Badge";
import { GOAL_TYPE_ICON, GOAL_TYPE_LABEL, goalTargetLabel, type Goal } from "../../features/goals/goals";
import type { GoalProgress } from "../../features/goals/goals";

const MONTHS_ABBR = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function fmtDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_ABBR[m - 1]} ${y}`;
}

function statusOf(progress: GoalProgress | null): { label: string; variant: "success" | "info" | "neutral" } {
  if (!progress) return { label: "Pendiente de datos", variant: "neutral" };
  return progress.pct >= 100 ? { label: "Completado", variant: "success" } : { label: "En curso", variant: "info" };
}

export function GoalCard({
  goal,
  progress,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  progress: GoalProgress | null;
  onEdit: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const Icon = GOAL_TYPE_ICON[goal.type];
  const status = statusOf(progress);

  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
            <Icon size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{goal.name}</p>
              <Badge variant={status.variant} dot={status.variant !== "neutral"}>{status.label}</Badge>
            </div>
            <p className="text-xs text-stadio-gray dark:text-white/50">
              {GOAL_TYPE_LABEL[goal.type]} · Meta: {goalTargetLabel(goal)}
            </p>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Acciones del objetivo"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="rounded-lg p-1.5 text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            >
              <MoreVertical size={16} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} aria-hidden />
                <div role="menu" className="absolute right-0 z-20 mt-1 w-40 overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-stadio-gray-dark">
                  <button
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); onEdit(goal); }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-stadio-black hover:bg-stadio-gray-light dark:text-white dark:hover:bg-white/10"
                  >
                    <Pencil size={14} /> Editar
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => { setMenuOpen(false); onDelete(goal); }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-semibold text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 size={14} /> Eliminar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {progress ? (
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
              <span>{progress.currentLabel}</span>
              <span>{progress.pct}%</span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
              <div className="h-full rounded-full bg-stadio-red" style={{ width: `${progress.pct}%` }} />
            </div>
          </div>
        ) : (
          <p className="text-xs text-stadio-gray dark:text-white/50">Aún no hay datos suficientes para calcular el progreso.</p>
        )}

        {goal.deadline && (
          <p className="text-xs text-stadio-gray dark:text-white/40">Fecha límite: {fmtDay(goal.deadline)}</p>
        )}
      </CardBody>
    </Card>
  );
}
