import { AlertTriangle, Eye, Plus, Trash2 } from "lucide-react";
import { Card, CardHeader, CardBody } from "../Card";
import { Badge } from "../Badge";
import { Button } from "../Button";
import type { Incident } from "../../types";
import { severityRank, severityVariant } from "../../features/facilities/incidents";

export type IncidentFilter = "Todas" | Incident["status"];

const FILTERS: IncidentFilter[] = ["Todas", "Abierta", "En proceso", "Resuelta"];

const GROUPS: { status: Incident["status"]; label: string }[] = [
  { status: "Abierta", label: "Abiertas" },
  { status: "En proceso", label: "En proceso" },
  { status: "Resuelta", label: "Resueltas" },
];

function statusVariant(status: Incident["status"]): "error" | "warning" | "success" {
  if (status === "Abierta") return "error";
  if (status === "En proceso") return "warning";
  return "success";
}

interface IncidentBoardProps {
  incidents: Incident[];
  filter: IncidentFilter;
  onFilterChange: (filter: IncidentFilter) => void;
  canManage: boolean;
  canDelete?: boolean;
  onRegister: () => void;
  onSelect: (incident: Incident) => void;
  onDelete?: (incident: Incident) => void;
}

export function IncidentBoard({
  incidents,
  filter,
  onFilterChange,
  canManage,
  canDelete = false,
  onRegister,
  onSelect,
  onDelete,
}: IncidentBoardProps) {
  const open = incidents.filter((incident) => incident.status === "Abierta").length;
  const inProgress = incidents.filter((incident) => incident.status === "En proceso").length;
  const resolved = incidents.filter((incident) => incident.status === "Resuelta").length;

  const visibleGroups = GROUPS.filter((group) => filter === "Todas" || group.status === filter);

  return (
    <Card id="incidencias" className="scroll-mt-24">
      <CardHeader
        title="INCIDENCIAS"
        subtitle={`${open} ${open === 1 ? "abierta" : "abiertas"} · ${inProgress} en proceso · ${resolved} ${
          resolved === 1 ? "resuelta" : "resueltas"
        }`}
        action={
          canManage ? (
            <Button size="sm" onClick={onRegister}>
              <Plus size={14} /> Registrar
            </Button>
          ) : (
            <AlertTriangle size={18} className="text-stadio-gray" />
          )
        }
      />
      <CardBody className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onFilterChange(item)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                filter === item
                  ? "bg-stadio-red text-white"
                  : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-gray-200 dark:bg-white/10 dark:text-white/60 dark:hover:bg-white/15"
              }`}
            >
              {item === "Todas" ? "Todas" : item === "Abierta" ? "Abiertas" : item === "En proceso" ? "En proceso" : "Resueltas"}
            </button>
          ))}
        </div>

        {visibleGroups.map((group) => {
          const groupIncidents = incidents.filter((incident) => incident.status === group.status);
          const isResolved = group.status === "Resuelta";

          return (
            <div key={group.status} className="space-y-2">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    group.status === "Abierta"
                      ? "bg-stadio-red"
                      : group.status === "En proceso"
                        ? "bg-stadio-amber"
                        : "bg-stadio-green"
                  }`}
                />
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    isResolved ? "text-stadio-gray dark:text-white/40" : "text-stadio-gray-dark dark:text-white/70"
                  }`}
                >
                  {group.label}
                </p>
                <Badge variant={isResolved ? "neutral" : statusVariant(group.status)}>
                  {groupIncidents.length}
                </Badge>
              </div>

              {groupIncidents.length === 0 ? (
                <p className="rounded-xl border border-gray-100 p-3 text-xs text-stadio-gray dark:border-white/10 dark:text-white/40">
                  No hay incidencias en este estado.
                </p>
              ) : (
                <div className={`space-y-2 ${isResolved ? "opacity-75" : ""}`}>
                  {[...groupIncidents].sort((a, b) => severityRank(b.severity) - severityRank(a.severity)).map((incident) => (
                    <div
                      key={incident.id}
                      className={`rounded-xl border p-3 ${
                        incident.safety
                          ? "border-stadio-red/40 bg-stadio-red/5 dark:border-red-900/60 dark:bg-red-950/20"
                          : "border-gray-100 dark:border-white/10"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-stadio-black dark:text-white">
                              {incident.title}
                            </p>
                            {incident.safety && (
                              <Badge variant="error">
                                <AlertTriangle size={11} /> Seguridad
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-stadio-gray">
                            {incident.location} · {incident.date}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant={severityVariant(incident.severity)}>
                            Gravedad {incident.severity}
                          </Badge>
                          {incident.serviceImpact && (
                            <Badge variant="neutral">Afecta al servicio</Badge>
                          )}
                          <Badge variant={statusVariant(incident.status)}>{incident.status}</Badge>
                        </div>
                      </div>

                      <p className="mt-1.5 text-xs text-stadio-gray-dark dark:text-white/60">
                        {incident.description}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Ver detalles de ${incident.title}`}
                          title="Ver detalles"
                          onClick={() => onSelect(incident)}
                        >
                          <Eye size={15} />
                        </Button>
                        {canDelete && onDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-stadio-red hover:bg-red-50 dark:hover:bg-red-950/30"
                            aria-label={`Eliminar ${incident.title}`}
                            title="Eliminar"
                            onClick={() => onDelete(incident)}
                          >
                            <Trash2 size={15} />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
