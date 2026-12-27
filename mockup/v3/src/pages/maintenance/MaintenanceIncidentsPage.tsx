import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, MapPin, Wrench } from "lucide-react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { useAuth } from "../../features/auth/authContext";
import { findEmployeeById } from "../../data/employees";
import {
  INCIDENT_AREA_LABELS,
  getIncidentArea,
  severityRank,
  severityVariant,
} from "../../features/facilities/incidents";
import {
  updateIncidents,
  useIncidentState,
} from "../../features/facilities/facilitiesStore";
import { appendAudit } from "../../features/settings/auditLog";
import { useToast } from "../../hooks/useToast";
import type { Incident } from "../../types";

type Filter = "pending" | Incident["status"];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "pending", label: "Pendientes" },
  { id: "Abierta", label: "Abiertas" },
  { id: "En proceso", label: "En proceso" },
  { id: "Resuelta", label: "Reparadas" },
];

function todayText(): string {
  return new Date().toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusVariant(status: Incident["status"]): "error" | "warning" | "success" {
  if (status === "Abierta") return "error";
  if (status === "En proceso") return "warning";
  return "success";
}

export function MaintenanceIncidentsPage() {
  const { maintenanceEmployeeId } = useAuth();
  const { notify } = useToast();
  const incidents = useIncidentState();
  const employee = findEmployeeById(maintenanceEmployeeId ?? "emp13");
  const [filter, setFilter] = useState<Filter>("pending");

  const open = incidents.filter((incident) => incident.status === "Abierta").length;
  const inProgress = incidents.filter((incident) => incident.status === "En proceso").length;
  const resolved = incidents.filter((incident) => incident.status === "Resuelta").length;
  const pending = open + inProgress;

  const visible = incidents
    .filter((incident) =>
      filter === "pending" ? incident.status !== "Resuelta" : incident.status === filter
    )
    .sort(
      (a, b) =>
        severityRank(b.severity) - severityRank(a.severity) ||
        a.title.localeCompare(b.title, "es")
    );

  const changeStatus = (incident: Incident, status: Incident["status"]) => {
    updateIncidents((current) =>
      current.map((item) =>
        item.id === incident.id
          ? {
              ...item,
              status,
              resolvedAt: status === "Resuelta" ? todayText() : undefined,
            }
          : item
      )
    );
    appendAudit(
      "Incidencias",
      status === "Resuelta"
        ? `Incidencia ${incident.title} marcada como reparada.`
        : `Incidencia ${incident.title} iniciada para reparación.`,
      incident.location,
      employee?.name ?? "Mantenimiento"
    );
    notify(
      status === "Resuelta"
        ? "Incidencia marcada como reparada"
        : "Reparación iniciada",
      "success"
    );
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Incidencias
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Avisos de incidencias para reparar y cerrar cuando estén solucionadas.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          icon={AlertTriangle}
          label="Abiertas"
          value={open}
          tone="error"
        />
        <StatCard
          icon={Clock}
          label="En proceso"
          value={inProgress}
          tone="warning"
        />
        <StatCard
          icon={CheckCircle2}
          label="Reparadas"
          value={resolved}
          tone="success"
        />
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  aria-pressed={filter === item.id}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    filter === item.id
                      ? "bg-stadio-red text-white"
                      : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-gray-200 dark:bg-white/10 dark:text-white/60 dark:hover:bg-white/15"
                  }`}
                >
                  {item.label}
                  {item.id === "pending" && pending > 0 ? ` (${pending})` : ""}
                </button>
              ))}
            </div>
            <Badge variant="neutral">{visible.length} incidencias</Badge>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              title="Sin incidencias pendientes"
              message={
                filter === "pending"
                  ? "No hay incidencias pendientes de reparar."
                  : "No hay incidencias con este estado."
              }
            />
          ) : (
            <div className="space-y-2">
              {visible.map((incident) => (
                <div
                  key={incident.id}
                  className={`rounded-xl border p-3 ${
                    incident.safety
                      ? "border-stadio-red/40 bg-stadio-red/5 dark:border-red-900/60 dark:bg-red-950/20"
                      : "border-gray-100 dark:border-white/10"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stadio-black dark:text-white">
                        {incident.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stadio-gray dark:text-white/50">
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={12} /> {incident.location}
                        </span>
                        <span>· {INCIDENT_AREA_LABELS[getIncidentArea(incident)]}</span>
                        <span>· {incident.date}</span>
                      </p>
                      <p className="mt-1.5 text-xs text-stadio-gray-dark dark:text-white/60">
                        {incident.description}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge variant={severityVariant(incident.severity)}>
                          Gravedad {incident.severity}
                        </Badge>
                        <Badge variant={statusVariant(incident.status)}>
                          {incident.status}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {incident.status === "Abierta" && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => changeStatus(incident, "En proceso")}
                        >
                          <Wrench size={14} /> Iniciar reparación
                        </Button>
                      )}
                      {incident.status !== "Resuelta" ? (
                        <Button
                          size="sm"
                          onClick={() => changeStatus(incident, "Resuelta")}
                        >
                          <CheckCircle2 size={14} /> Marcar como reparada
                        </Button>
                      ) : (
                        <Badge variant="success">
                          Reparada{incident.resolvedAt ? ` · ${incident.resolvedAt}` : ""}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof AlertTriangle;
  label: string;
  value: number;
  tone: "error" | "warning" | "success";
}) {
  const toneClass =
    tone === "error"
      ? "bg-red-100 text-stadio-red dark:bg-red-950/40"
      : tone === "warning"
        ? "bg-stadio-amber-bg text-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
        : "bg-stadio-green-bg text-stadio-green dark:bg-green-950/30 dark:text-green-300";

  return (
    <Card>
      <CardBody className="p-4">
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${toneClass}`}>
          <Icon size={16} />
        </span>
        <p className="mt-2 text-2xl font-extrabold text-stadio-black dark:text-white">
          {value}
        </p>
        <p className="text-xs text-stadio-gray">{label}</p>
      </CardBody>
    </Card>
  );
}
