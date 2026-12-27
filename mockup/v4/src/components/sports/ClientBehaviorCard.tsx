import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Badge } from "../Badge";
import { Card, CardBody, CardHeader } from "../Card";
import { EmptyState } from "../EmptyState";
import {
  formatBehaviorScore,
  useClientBehavior,
  type BehaviorStatus,
} from "../../features/sports/clientBehavior";

const VARIANTS: Record<BehaviorStatus, "success" | "warning" | "error"> = {
  excellent: "success",
  good: "success",
  regular: "warning",
  bad: "error",
};

const BAR_COLOR: Record<BehaviorStatus, string> = {
  excellent: "bg-stadio-green",
  good: "bg-stadio-green",
  regular: "bg-stadio-amber",
  bad: "bg-stadio-red",
};

function formatDateTime(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ClientBehaviorCard({ clientId }: { clientId: string }) {
  const behavior = useClientBehavior(clientId);
  const history = [...behavior.history].reverse().slice(0, 20);
  const pct = Math.max(
    0,
    Math.min(100, ((behavior.score - 1) / 9) * 100)
  );

  return (
    <Card>
      <CardHeader
        title="NOTA COMO CLIENTE"
        subtitle="Actuaciones y comportamientos en los deportes"
        action={
          <Badge variant={VARIANTS[behavior.status]} dot>
            {behavior.label}
          </Badge>
        }
      />
      <CardBody className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-3xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              {formatBehaviorScore(behavior.score)}
              <span className="ml-1 text-base font-bold text-stadio-gray dark:text-white/40">
                / 10
              </span>
            </p>
          </div>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
          <div
            className={`h-full rounded-full ${BAR_COLOR[behavior.status]}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {history.length === 0 ? (
          <EmptyState
            title="Sin movimientos de nota"
            message="La nota cambia al pasar lista en clases de pádel y tenis o cuando el entrenador la ajusta."
          />
        ) : (
          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray dark:text-white/50">
              Historial de comportamiento
            </p>
            {history.map((entry) => {
              const positive = entry.delta > 0;
              const isCoach = entry.kind === "coach_adjustment";
              return (
                <div
                  key={entry.id}
                  className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                        positive
                          ? "bg-stadio-green-bg text-stadio-green dark:bg-green-950/40 dark:text-green-300"
                          : "bg-red-100 text-stadio-red dark:bg-red-950/40 dark:text-red-300"
                      }`}
                    >
                      {isCoach ? (
                        positive ? (
                          <ArrowUpRight size={16} />
                        ) : (
                          <ArrowDownRight size={16} />
                        )
                      ) : (
                        <CheckCircle2 size={16} />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stadio-black dark:text-white">
                        {entry.note}
                      </p>
                      <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                        {isCoach
                          ? `Entrenador: ${entry.coachName ?? "—"}`
                          : entry.attendance === "attended"
                            ? "Asistencia en clase"
                            : entry.attendance === "absent"
                              ? "Ausencia en clase"
                              : "Cambio de asistencia"}
                        {entry.sessionLabel ? ` · ${entry.sessionLabel}` : ""}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-stadio-gray dark:text-white/40">
                        <Clock size={11} /> {formatDateTime(entry.date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant="neutral">
                      {formatBehaviorScore(entry.score)}
                    </Badge>
                    <Badge variant={positive ? "success" : "error"}>
                      {positive ? "+" : "−"}
                      {formatBehaviorScore(Math.abs(entry.delta))}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
