import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Modal } from "../Modal";
import { Button } from "../Button";
import { Field, Input } from "../Input";
import type { FloorZone } from "../../features/facilities/floorPlanData";
import { toLocalDateKey } from "../../utils/date";

interface OccupancyFormProps {
  open: boolean;
  onClose: () => void;
  zones: FloorZone[];
  instructorName: string;
  onSubmit: (data: { date: string; time: string; zones: Record<string, number> }) => void;
}

function currentTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function OccupancyForm({
  open,
  onClose,
  zones,
  instructorName,
  onSubmit,
}: OccupancyFormProps) {
  const [date, setDate] = useState(() => toLocalDateKey(new Date()));
  const [time, setTime] = useState(currentTime);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(zones.map((zone) => [zone.id, ""]))
  );
  const [error, setError] = useState("");

  const setValue = (zoneId: string, raw: string) => {
    setValues((current) => ({ ...current, [zoneId]: raw }));
    if (error) setError("");
  };

  const missing = zones.filter((zone) => values[zone.id] === "");
  const invalid = zones.filter(
    (zone) => values[zone.id] !== "" && !/^\d+$/.test(values[zone.id])
  );
  const complete = missing.length === 0 && invalid.length === 0;

  const submit = () => {
    if (!date || !time) {
      setError("Indica la fecha y la hora del recuento.");
      return;
    }
    if (invalid.length > 0) {
      setError("Solo se admiten números enteros iguales o superiores a cero.");
      return;
    }
    if (!complete) {
      setError("Completa el número de personas de todas las zonas.");
      return;
    }
    onSubmit({
      date,
      time,
      zones: Object.fromEntries(
        zones.map((zone) => [zone.id, Number(values[zone.id])])
      ),
    });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Registrar ocupación">
      <div className="space-y-4">
        <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/40 p-3 dark:border-white/10 dark:bg-white/5">
          <p className="text-xs text-stadio-gray">
            Instructor: <span className="font-bold text-stadio-black dark:text-white">{instructorName}</span>
          </p>
          <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
            Un único recuento con todas las zonas a la misma hora.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Fecha">
            <Input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                if (error) setError("");
              }}
            />
          </Field>
          <Field label="Hora">
            <Input
              type="time"
              value={time}
              onChange={(event) => {
                setTime(event.target.value);
                if (error) setError("");
              }}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {zones.map((zone) => {
            const pending = values[zone.id] === "";
            const invalidValue = !pending && !/^\d+$/.test(values[zone.id]);
            const hasIssue = pending || invalidValue;
            return (
              <label
                key={zone.id}
                className={`rounded-xl border p-3 transition-colors ${
                  hasIssue
                    ? "border-stadio-red/30 bg-stadio-red/5"
                    : "border-gray-100 dark:border-white/10"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stadio-black dark:text-white">
                    {zone.name}
                  </span>
                  {pending ? (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-stadio-red">
                      Pendiente
                    </span>
                  ) : invalidValue ? (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-stadio-red">
                      Inválido
                    </span>
                  ) : (
                    <CheckCircle2 size={14} className="text-stadio-green" />
                  )}
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={values[zone.id]}
                  onChange={(event) => setValue(zone.id, event.target.value)}
                  placeholder="0"
                  className="mt-2"
                  aria-label={`Personas en ${zone.name}`}
                  aria-invalid={invalidValue}
                />
              </label>
            );
          })}
        </div>

        {missing.length > 0 && (
          <p className="text-xs font-semibold text-stadio-red">
            Faltan {missing.length} {missing.length === 1 ? "zona" : "zonas"} por completar.
          </p>
        )}
        {invalid.length > 0 && (
          <p className="text-xs font-semibold text-stadio-red">
            Solo se admiten números enteros iguales o superiores a cero.
          </p>
        )}
        {error && <p className="text-xs font-semibold text-stadio-red">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!complete}>
            GUARDAR RECUENTO
          </Button>
        </div>
      </div>
    </Modal>
  );
}
