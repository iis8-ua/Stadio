import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Card, CardHeader, CardBody } from "./Card";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { Field, Input } from "./Input";
import { EmptyState } from "./EmptyState";
import {
  addMeasurement,
  todayISO,
  useMeasurements,
  type Measurement,
} from "../features/measurements/measurements";
import {
  formatLength,
  formatWeight,
  toBaseLength,
  toBaseWeight,
  usePreferences,
  type Preferences,
} from "../features/settings/preferences";
import { useToast } from "../hooks/useToast";

type Range = "3m" | "year" | "all";
type NumericField = Exclude<keyof Measurement, "id" | "date">;
type MeasureUnit = "weight" | "length";

const RANGES: { id: Range; label: string; months: number | null }[] = [
  { id: "3m", label: "3 meses", months: 3 },
  { id: "year", label: "Año", months: 12 },
  { id: "all", label: "Todo el tiempo", months: null },
];

const MONTHS_ABBR = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const FIELDS: { key: NumericField; label: string; unit: MeasureUnit; required?: boolean }[] = [
  { key: "weight", label: "Peso corporal", unit: "weight", required: true },
  { key: "waist", label: "Cintura", unit: "length" },
  { key: "leanMass", label: "Masa Corporal magra", unit: "weight" },
  { key: "neck", label: "Cuello", unit: "length" },
  { key: "shoulder", label: "Hombro", unit: "length" },
  { key: "chest", label: "Pecho", unit: "length" },
  { key: "bicepsLeft", label: "Bíceps izquierdo", unit: "length" },
  { key: "bicepsRight", label: "Bíceps derecho", unit: "length" },
  { key: "forearmLeft", label: "Antebrazo izquierdo", unit: "length" },
  { key: "forearmRight", label: "Antebrazo derecho", unit: "length" },
  { key: "abdomen", label: "Abdomen", unit: "length" },
  { key: "hips", label: "Caderas", unit: "length" },
  { key: "thighLeft", label: "Muslo izquierdo", unit: "length" },
  { key: "thighRight", label: "Muslo derecho", unit: "length" },
  { key: "calfLeft", label: "Pantorrilla izquierda", unit: "length" },
  { key: "calfRight", label: "Pantorrilla derecha", unit: "length" },
];

function unitLabel(field: { unit: MeasureUnit }, prefs: Preferences): string {
  return field.unit === "weight" ? prefs.weightUnit : prefs.lengthUnit;
}

function formatMeasure(value: number, unit: MeasureUnit, prefs: Preferences): string {
  return unit === "weight" ? formatWeight(value, prefs) : formatLength(value, prefs);
}

function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${MONTHS_ABBR[m - 1]} ${d}, ${y}`;
}

export function ClientMeasurements() {
  const { notify } = useToast();
  const prefs = usePreferences();
  const measures = useMeasurements();
  const [range, setRange] = useState<Range>("3m");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const sorted = useMemo(() => [...measures].sort((a, b) => b.date.localeCompare(a.date)), [measures]);

  const filtered = useMemo(() => {
    if (range === "all" || sorted.length === 0) return sorted;
    const months = range === "3m" ? 3 : 12;
    const [y, m] = sorted[0].date.split("-").map(Number);
    const cutoff = new Date(y, m - 1 - (months - 1), 1);
    return sorted.filter((x) => {
      const [xy, xm] = x.date.split("-").map(Number);
      return new Date(xy, xm - 1, 1) >= cutoff;
    });
  }, [sorted, range]);

  const openForm = () => {
    setDraft({});
    setOpen(true);
  };

  const save = () => {
    const weight = Number(draft.weight);
    if (!draft.weight || Number.isNaN(weight) || weight <= 0) {
      notify("El peso es obligatorio", "warning");
      return;
    }
    const data: Omit<Measurement, "id"> = { date: todayISO(), weight: 0 };
    for (const field of FIELDS) {
      const raw = draft[field.key];
      if (!raw) continue;
      const value = Number(raw);
      if (Number.isNaN(value)) continue;
      const base = field.unit === "weight" ? toBaseWeight(value, prefs) : toBaseLength(value, prefs);
      data[field.key] = Math.round(base * 10) / 10;
    }
    addMeasurement(data);
    setOpen(false);
    notify("Medida registrada");
  };

  return (
    <Card>
      <CardHeader
        title="MEDIDAS CORPORALES"
        subtitle={`${filtered.length} ${filtered.length === 1 ? "registro" : "registros"}`}
        action={
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRange(r.id)}
                  aria-pressed={range === r.id}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    range === r.id
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={openForm}>
              <Plus size={15} /> MEDIDA
            </Button>
          </div>
        }
      />
      <CardBody>
        {filtered.length === 0 ? (
          <EmptyState title="No hay medidas en este periodo" message="Pulsa + Medida para registrar una nueva." />
        ) : (
          <div className="space-y-2">
            {filtered.map((m) => {
              const extra = FIELDS.filter((f) => f.key !== "weight" && m[f.key] != null);
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold capitalize text-stadio-gray dark:text-white/50">
                      {formatDate(m.date)}
                    </p>
                    {extra.length > 0 && (
                      <p className="mt-1 truncate text-[11px] text-stadio-gray dark:text-white/40">
                        {extra.map((f) => `${f.label}: ${formatMeasure(m[f.key] as number, f.unit, prefs)}`).join(" · ")}
                      </p>
                    )}
                  </div>
                  <p className="shrink-0 text-lg font-extrabold text-stadio-black dark:text-white">
                    {formatWeight(m.weight, prefs)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </CardBody>

      <Modal open={open} onClose={() => setOpen(false)} title="Registrar medida">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <Field
                key={field.key}
                label={`${field.label} (${unitLabel(field, prefs)})${field.required ? " *" : ""}`}
              >
                <Input
                  type="number"
                  step="any"
                  min={0}
                  inputMode="decimal"
                  value={draft[field.key] ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d, [field.key]: e.target.value }))}
                  placeholder={field.required ? "Obligatorio" : "—"}
                />
              </Field>
            ))}
          </div>
          <Button className="w-full" onClick={save}>
            GUARDAR MEDIDA
          </Button>
        </div>
      </Modal>
    </Card>
  );
}
