import { Card, CardBody, CardHeader } from "../../Card";
import { Badge } from "../../Badge";
import { Users, Wrench, AlertTriangle, Building2, ClipboardList } from "lucide-react";
import { useEquipmentState } from "../../../features/facilities/facilitiesStore";
import { useFacilitySpaces } from "../../../features/facilities/spacesStore";
import { useIncidentState } from "../../../features/facilities/facilitiesStore";
import { useMaintenanceRecords } from "../../../features/facilities/maintenanceStore";
import { severityVariant } from "../../../features/facilities/incidents";

export function FacilitiesSummary() {
  const equipment = useEquipmentState();
  const spaces = useFacilitySpaces();
  const incidents = useIncidentState();
  const maintenance = useMaintenanceRecords();
  const available = equipment.filter((item) => item.status === "Disponible").length;
  const inMaintenance = equipment.filter((item) => item.status === "Mantenimiento").length;
  const outOfService = equipment.filter((item) => item.status === "Fuera de servicio").length;
  const availableSpaces = spaces.filter((space) => space.status === "Disponible").length;
  const openIncidents = incidents.filter((incident) => incident.status !== "Resuelta").length;
  const pendingMaintenance = maintenance.filter((record) => record.status !== "Completado").length;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <SummaryStat icon={Users} label="Equipos disponibles" value={available} tone="success" />
        <SummaryStat icon={Wrench} label="En mantenimiento" value={inMaintenance} tone="warning" />
        <SummaryStat icon={AlertTriangle} label="Fuera de servicio" value={outOfService} tone="error" />
        <SummaryStat icon={Building2} label="Espacios disponibles" value={availableSpaces} tone="success" />
        <SummaryStat icon={AlertTriangle} label="Incidencias abiertas" value={openIncidents} tone="warning" />
        <SummaryStat icon={ClipboardList} label="Mantenimientos pendientes" value={pendingMaintenance} tone="neutral" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Equipamiento que requiere atención" />
          <CardBody className="space-y-2">
            {equipment.filter((item) => item.status !== "Disponible").length === 0 ? (
              <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
                Todo el equipamiento está disponible.
              </p>
            ) : (
              equipment
                .filter((item) => item.status !== "Disponible")
                .map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div>
                      <p className="text-sm font-bold text-stadio-black dark:text-white">{item.name}</p>
                      <p className="text-xs text-stadio-gray">{item.type} · {item.location || "Sin ubicación"}</p>
                    </div>
                    <Badge variant={item.status === "Mantenimiento" ? "warning" : item.status === "Fuera de servicio" ? "error" : "neutral"} dot>
                      {item.status}
                    </Badge>
                  </div>
                ))
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Espacios que requieren atención" />
          <CardBody className="space-y-2">
            {spaces.filter((space) => space.status !== "Disponible").length === 0 ? (
              <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
                Todos los espacios están disponibles.
              </p>
            ) : (
              spaces
                .filter((space) => space.status !== "Disponible")
                .map((space) => (
                  <div key={space.id} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div>
                      <p className="text-sm font-bold text-stadio-black dark:text-white">{space.name}</p>
                      <p className="text-xs text-stadio-gray">{space.category}</p>
                    </div>
                    <Badge variant={space.status === "Mantenimiento" ? "warning" : "error"} dot>{space.status}</Badge>
                  </div>
                ))
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Incidencias recientes" subtitle="Últimas incidencias registradas" />
        <CardBody className="space-y-2">
          {incidents.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              No hay incidencias registradas.
            </p>
          ) : (
            incidents.slice(0, 5).map((incident) => (
              <div key={incident.id} className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{incident.title}</p>
                  <p className="text-xs text-stadio-gray">{incident.location} · {incident.date}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={severityVariant(incident.severity)}>{incident.severity}</Badge>
                  <Badge variant={incident.status === "Resuelta" ? "success" : incident.status === "En proceso" ? "warning" : "error"} dot>
                    {incident.status}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  tone: "success" | "warning" | "error" | "neutral";
}) {
  const styles = {
    success: "bg-stadio-green-bg text-stadio-green",
    warning: "bg-stadio-amber-bg text-amber-700",
    error: "bg-red-100 text-stadio-red",
    neutral: "bg-stadio-red/10 text-stadio-red",
  };
  return (
    <Card>
      <CardBody className="p-4">
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${styles[tone]}`}>
          <Icon size={16} />
        </span>
        <p className="mt-2 text-2xl font-extrabold text-stadio-black dark:text-white">{value}</p>
        <p className="text-xs text-stadio-gray">{label}</p>
      </CardBody>
    </Card>
  );
}
