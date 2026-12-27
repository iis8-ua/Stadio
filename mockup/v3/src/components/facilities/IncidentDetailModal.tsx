import { useState } from "react";
import { AlertTriangle, CalendarDays, MapPin } from "lucide-react";
import { Modal } from "../Modal";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Field, Select } from "../Input";
import type { Incident } from "../../types";
import {
  INCIDENT_AREA_LABELS,
  getIncidentArea,
  severityVariant,
  shouldNotifyClients,
} from "../../features/facilities/incidents";

function statusVariant(status: Incident["status"]): "error" | "warning" | "success" {
  if (status === "Abierta") return "error";
  if (status === "En proceso") return "warning";
  return "success";
}

interface IncidentDetailModalProps {
  incident: Incident | null;
  canManage: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: Incident["status"]) => void;
}

export function IncidentDetailModal({
  incident,
  canManage,
  onClose,
  onStatusChange,
}: IncidentDetailModalProps) {
  const [status, setStatus] = useState<Incident["status"]>(incident?.status ?? "Abierta");

  return (
    <Modal open={incident !== null} onClose={onClose} title={incident?.title ?? "Incidencia"}>
      {incident && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(incident.status)}>{incident.status}</Badge>
            <Badge variant={severityVariant(incident.severity)}>Gravedad {incident.severity}</Badge>
            {incident.safety && (
              <Badge variant="error">
                <AlertTriangle size={11} /> Seguridad
              </Badge>
            )}
          </div>

          {incident.serviceImpact && (
            <div className="flex items-start gap-2 rounded-xl border border-stadio-amber/30 bg-stadio-amber-bg p-3 text-xs text-stadio-gray-dark dark:text-white/70">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-stadio-amber" />
              <p>
                Afecta al servicio
                {shouldNotifyClients(incident)
                  ? " y se ha comunicado a los clientes por ser una incidencia grave."
                  : " (solo aviso interno; los clientes solo reciben incidencias graves)."}
              </p>
            </div>
          )}

          {incident.safety && (
            <div className="flex items-start gap-2 rounded-xl border border-stadio-red/30 bg-stadio-red/5 p-3 text-xs text-stadio-gray-dark dark:text-white/70">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-stadio-red" />
              <p>
                Incidencia marcada como seguridad. Revisa el riesgo antes de permitir el uso del
                equipo o la instalación.
              </p>
            </div>
          )}

          <p className="text-sm text-stadio-gray-dark dark:text-white/70">{incident.description}</p>

          <div className="space-y-1.5 text-xs text-stadio-gray-dark dark:text-white/60">
            <p className="flex items-center gap-2">
              <MapPin size={14} className="text-stadio-red" /> {incident.location}
            </p>
            <p className="flex items-center gap-2">
              <span className="inline-block w-3.5 text-center text-stadio-red">•</span>
              Área: {INCIDENT_AREA_LABELS[getIncidentArea(incident)]}
            </p>
            <p className="flex items-center gap-2">
              <CalendarDays size={14} className="text-stadio-red" /> {incident.date}
            </p>
          </div>

          {canManage && (
            <div className="space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
              <Field label="Cambiar estado">
                <Select
                  value={status}
                  onChange={(event) => setStatus(event.target.value as Incident["status"])}
                >
                  <option value="Abierta">Abierta</option>
                  <option value="En proceso">En proceso</option>
                  <option value="Resuelta">Resuelta</option>
                </Select>
              </Field>
              <Button
                className="w-full"
                onClick={() => {
                  onStatusChange(incident.id, status);
                  onClose();
                }}
              >
                GUARDAR ESTADO
              </Button>
              <p className="text-[11px] text-stadio-gray dark:text-white/40">
                El cambio se guarda localmente en esta demo. La sincronización con el backend está
                pendiente.
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
