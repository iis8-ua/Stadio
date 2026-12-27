import { AlertTriangle, RotateCw, Trash2, Wrench, X } from "lucide-react";
import { Card, CardHeader, CardBody } from "../Card";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Field, Select } from "../Input";
import type { Equipment, EquipmentStatus, Incident } from "../../types";
import { severityVariant } from "../../features/facilities/incidents";
import { FLOOR_ZONES, STATUS_LABELS, type FloorPlacement } from "../../features/facilities/floorPlanData";
import { formatEquipmentDate } from "../../features/facilities/equipmentDates";

const STATUS_OPTIONS: EquipmentStatus[] = [
  "Disponible",
  "Mantenimiento",
  "Fuera de servicio",
  "No disponible",
];

function statusVariant(status: EquipmentStatus): "success" | "warning" | "error" | "neutral" {
  if (status === "Disponible") return "success";
  if (status === "Mantenimiento") return "warning";
  if (status === "No disponible") return "neutral";
  return "error";
}

function incidentVariant(status: Incident["status"]): "error" | "warning" | "success" {
  if (status === "Abierta") return "error";
  if (status === "En proceso") return "warning";
  return "success";
}

interface EquipmentDetailPanelProps {
  equipment: Equipment;
  placement: FloorPlacement;
  incidents: Incident[];
  editing: boolean;
  canManage: boolean;
  onClose: () => void;
  onStatusChange: (status: EquipmentStatus) => void;
  onRegisterIncident: () => void;
  onZoneChange: (zone: string) => void;
  onRotate: () => void;
  onRemoveFromPlan: () => void;
  onViewIncidents: () => void;
}

export function EquipmentDetailPanel({
  equipment,
  placement,
  incidents,
  editing,
  canManage,
  onClose,
  onStatusChange,
  onRegisterIncident,
  onZoneChange,
  onRotate,
  onRemoveFromPlan,
  onViewIncidents,
}: EquipmentDetailPanelProps) {
  const relatedIncidents = incidents.filter(
    (incident) =>
      incident.location === equipment.name || incident.location === equipment.location
  );

  return (
    <Card className="flex max-h-[600px] flex-col overflow-hidden">
      <CardHeader
        title="DETALLE DEL EQUIPO"
        subtitle={equipment.name}
        action={
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stadio-gray hover:bg-stadio-gray-light dark:hover:bg-white/10"
            aria-label="Cerrar detalle del equipo"
          >
            <X size={18} />
          </button>
        }
      />
      <CardBody className="space-y-4 overflow-y-auto">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusVariant(equipment.status)} dot>
            {STATUS_LABELS[equipment.status]}
          </Badge>
          <Badge variant="neutral">{equipment.type}</Badge>
          <Badge variant="neutral">{placement.zone}</Badge>
        </div>

        <div className="grid gap-2 text-xs text-stadio-gray-dark dark:text-white/60">
          <p>
            <span className="font-semibold text-stadio-black dark:text-white">ID:</span>{" "}
            {equipment.id}
          </p>
          <p>
            <span className="font-semibold text-stadio-black dark:text-white">Zona:</span>{" "}
            {placement.zone}
          </p>
          <p>
            <span className="font-semibold text-stadio-black dark:text-white">Última revisión:</span>{" "}
            {formatEquipmentDate(equipment.lastMaintenance) || "Sin datos"}
          </p>
          <p>
            <span className="font-semibold text-stadio-black dark:text-white">Próxima revisión:</span>{" "}
            {formatEquipmentDate(equipment.nextMaintenance) || "Sin datos"}
          </p>
        </div>

        {canManage && !editing && (
          <Field label="Estado del equipamiento">
            <Select
              value={equipment.status}
              onChange={(event) => onStatusChange(event.target.value as EquipmentStatus)}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABELS[status]}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {editing && (
          <div className="space-y-3 rounded-xl border border-stadio-red/20 bg-stadio-red/5 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-stadio-red">
              Modo edición
            </p>
            <Field label="Zona">
              <Select
                value={placement.zone}
                onChange={(event) => onZoneChange(event.target.value)}
              >
                {FLOOR_ZONES.map((zone) => (
                  <option key={zone.id} value={zone.name}>
                    {zone.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={onRotate}>
                <RotateCw size={14} /> GIRAR 90°
              </Button>
              <Button variant="danger" size="sm" onClick={onRemoveFromPlan}>
                <Trash2 size={14} /> QUITAR DEL PLANO
              </Button>
            </div>
            <p className="text-[11px] text-stadio-gray dark:text-white/40">
              La posición se guarda localmente. La sincronización con el backend está pendiente.
            </p>
          </div>
        )}

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
              Incidencias relacionadas
            </p>
            <Badge variant="neutral">{relatedIncidents.length}</Badge>
          </div>
          {relatedIncidents.length === 0 ? (
            <p className="rounded-lg border border-gray-100 p-2.5 text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
              Sin incidencias relacionadas.
            </p>
          ) : (
            <div className="space-y-1.5">
              {relatedIncidents.map((incident) => (
                <div
                  key={incident.id}
                  className={`rounded-lg border p-2.5 ${
                    incident.safety
                      ? "border-stadio-red/40 bg-stadio-red/5"
                      : "border-gray-100 dark:border-white/10"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-stadio-black dark:text-white">
                      {incident.title}
                    </p>
                    <Badge variant={incidentVariant(incident.status)}>{incident.status}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-stadio-gray">
                    {incident.date}
                  </p>
                  <Badge variant={severityVariant(incident.severity)}>
                    Gravedad {incident.severity}
                  </Badge>
                  {incident.safety && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-stadio-red">
                      <AlertTriangle size={12} /> Seguridad
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
          {canManage && (
            <Button size="sm" onClick={onRegisterIncident}>
              <Wrench size={14} /> REGISTRAR INCIDENCIA
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onViewIncidents}>
            VER INCIDENCIAS
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
