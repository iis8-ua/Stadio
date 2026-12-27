import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "../Modal";
import { Button } from "../Button";
import { Field, Input, Select, Textarea } from "../Input";
import type { Equipment, Incident } from "../../types";

interface IncidentFormModalProps {
  open: boolean;
  onClose: () => void;
  equipment: Equipment[];
  roomNames: string[];
  presetLocation?: string;
  onSubmit: (incident: Omit<Incident, "id" | "date" | "status">) => void;
}

export function IncidentFormModal({
  open,
  onClose,
  equipment,
  roomNames,
  presetLocation,
  onSubmit,
}: IncidentFormModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(presetLocation ?? equipment[0]?.name ?? "");
  const [severity, setSeverity] = useState<Incident["severity"]>("Media");
  const [serviceImpact, setServiceImpact] = useState(false);
  const [notifyClients, setNotifyClients] = useState(false);
  const [responsible, setResponsible] = useState("");
  const [safety, setSafety] = useState(false);
  const [error, setError] = useState("");

  const locations = [...new Set([...equipment.map((item) => item.name), ...roomNames])].sort(
    (a, b) => a.localeCompare(b, "es")
  );

  const submit = () => {
    if (!title.trim()) {
      setError("Indica un título para la incidencia.");
      return;
    }
    if (!description.trim()) {
      setError("Añade una descripción de la incidencia.");
      return;
    }
    if (!location) {
      setError("Selecciona el equipo o la instalación afectada.");
      return;
    }
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      location,
      severity,
      serviceImpact,
      notifyClients,
      responsible: responsible.trim() || undefined,
      safety,
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Registrar incidencia">
      <div className="space-y-3">
        <Field label="Título">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ej. Cable de polea desgastado"
          />
        </Field>

        <Field label="Descripción">
          <Textarea
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe qué ocurre y desde cuándo..."
          />
        </Field>

        <Field label="Equipo o instalación afectada">
          <Select value={location} onChange={(event) => setLocation(event.target.value)}>
            {locations.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Gravedad">
            <Select
              value={severity}
              onChange={(event) =>
                setSeverity(event.target.value as Incident["severity"])
              }
            >
              <option value="Baja">Baja</option>
              <option value="Media">Media</option>
              <option value="Alta">Alta</option>
              <option value="Crítica">Crítica</option>
            </Select>
          </Field>
          <Field label="Responsable">
            <Input
              value={responsible}
              onChange={(event) => setResponsible(event.target.value)}
              placeholder="Opcional"
            />
          </Field>
        </div>

        <label className="flex items-start gap-2 rounded-xl border border-gray-100 bg-stadio-gray-light/50 p-3 dark:border-white/10 dark:bg-white/5">
          <input
            type="checkbox"
            checked={serviceImpact}
            onChange={(event) => {
              setServiceImpact(event.target.checked);
              setNotifyClients(event.target.checked);
            }}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
          />
          <span className="text-xs text-stadio-gray-dark dark:text-white/70">
            <span className="block font-bold text-stadio-black dark:text-white">
              Afecta al servicio o impide el uso
            </span>
            Rotura de máquina, cierre de vestuario, piscina, pista u otra instalación.
          </span>
        </label>

        <label className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
          <input
            type="checkbox"
            checked={safety}
            onChange={(event) => setSafety(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
          />
          <span className="text-xs text-stadio-gray-dark dark:text-white/70">
            <span className="flex items-center gap-1 font-bold text-stadio-black dark:text-white">
              <AlertTriangle size={13} className="text-stadio-amber" /> Incidencia de seguridad
            </span>
            Marca esta opción si existe riesgo para las personas o el equipamiento.
          </span>
        </label>

        <label className="flex items-start gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10">
          <input
            type="checkbox"
            checked={notifyClients}
            disabled={!serviceImpact}
            onChange={(event) => setNotifyClients(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500 disabled:opacity-50"
          />
          <span className="text-xs text-stadio-gray-dark dark:text-white/70">
            <span className="block font-bold text-stadio-black dark:text-white">
              Avisar a los clientes
            </span>
            Solo debe activarse cuando la incidencia afecte a su experiencia o al uso de una instalación.
            Marca antes «Afecta al servicio».
          </span>
        </label>

        {error && <p className="text-xs font-semibold text-stadio-red">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit}>REGISTRAR INCIDENCIA</Button>
        </div>
      </div>
    </Modal>
  );
}
