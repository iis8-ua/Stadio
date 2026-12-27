import { useState } from "react";
import { Building2, ImagePlus, Save, Trash2 } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Field, Input, Select } from "../Input";
import { useToast } from "../../hooks/useToast";
import {
  useGymSettings,
  updateGymSettings,
  type GymSettings,
} from "../../features/settings/gymSettings";
import { appendAudit } from "../../features/settings/auditLog";

const TIMEZONES = [
  { value: "Europe/Madrid", label: "Europa/Madrid" },
  { value: "Europe/London", label: "Europa/Londres" },
  { value: "America/New_York", label: "América/Nueva York" },
  { value: "America/Mexico_City", label: "América/Ciudad de México" },
  { value: "UTC", label: "UTC" },
];

const CURRENCIES = [
  { value: "EUR", label: "Euro (EUR)" },
  { value: "USD", label: "Dólar estadounidense (USD)" },
  { value: "GBP", label: "Libra esterlina (GBP)" },
];

const EDITABLE_FIELDS: (keyof GymSettings)[] = [
  "name",
  "taxId",
  "capacity",
  "city",
  "address",
  "postalCode",
  "phone",
  "email",
  "logo",
  "timezone",
  "language",
  "currency",
];

function comparable(settings: GymSettings): string {
  return JSON.stringify(
    Object.fromEntries(EDITABLE_FIELDS.map((field) => [field, settings[field] ?? ""]))
  );
}

export function GymDataSettings() {
  const settings = useGymSettings();
  const { notify } = useToast();
  const [draft, setDraft] = useState<GymSettings>(settings);
  const [errors, setErrors] = useState<string[]>([]);
  const dirty = comparable(draft) !== comparable(settings);

  const set = <K extends keyof GymSettings>(key: K, value: GymSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const uploadLogo = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("El logotipo debe ser una imagen.", "error");
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      notify("El logotipo no puede superar 1,5 MB.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") set("logo", reader.result);
    };
    reader.onerror = () => notify("No se pudo leer la imagen.", "error");
    reader.readAsDataURL(file);
  };

  const validate = (): string[] => {
    const next: string[] = [];
    if (!draft.name.trim()) next.push("El nombre del gimnasio es obligatorio.");
    if (!draft.taxId.trim()) next.push("El CIF/NIF es obligatorio.");
    if (!Number.isFinite(draft.capacity) || draft.capacity < 1) {
      next.push("La capacidad debe ser un número mayor que cero.");
    }
    if (!draft.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
      next.push("Introduce un email de contacto válido.");
    }
    if (!draft.phone.trim()) next.push("El teléfono de contacto es obligatorio.");
    if (!draft.address.trim()) next.push("La dirección es obligatoria.");
    return next;
  };

  const save = () => {
    const nextErrors = validate();
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      notify("Revisa los campos marcados antes de guardar.", "error");
      return;
    }
    const patch: Partial<GymSettings> = {
      name: draft.name.trim(),
      taxId: draft.taxId.trim(),
      capacity: Math.round(draft.capacity),
      city: draft.city.trim(),
      address: draft.address.trim(),
      postalCode: draft.postalCode.trim(),
      phone: draft.phone.trim(),
      email: draft.email.trim(),
      logo: draft.logo,
      timezone: draft.timezone,
      language: draft.language,
      currency: draft.currency,
    };
    updateGymSettings(patch);
    setDraft((current) => ({ ...current, ...patch }));
    appendAudit("Datos del gimnasio", "Actualización de los datos generales.", patch.name ?? draft.name);
    notify("Datos del gimnasio guardados", "success");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Datos del gimnasio"
          subtitle="Información general y parámetros regionales del establecimiento"
          action={
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
              <Building2 size={17} />
            </span>
          }
        />
        <CardBody className="space-y-5">
          <div className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 dark:border-white/10 sm:flex-row sm:items-center">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-stadio-gray-light dark:border-white/10 dark:bg-white/5">
              {draft.logo ? (
                <img src={draft.logo} alt="Logotipo del gimnasio" className="h-full w-full object-contain" />
              ) : (
                <ImagePlus size={24} className="text-stadio-gray" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-stadio-black dark:text-white">Logotipo</p>
              <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                PNG, JPG o SVG. Máximo 1,5 MB.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <label className="inline-flex h-8 cursor-pointer items-center rounded-lg bg-stadio-gray-light px-3 text-xs font-semibold text-stadio-black hover:bg-gray-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15">
                  Subir imagen
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => uploadLogo(event.target.files?.[0])}
                  />
                </label>
                {draft.logo && (
                  <Button variant="ghost" size="sm" onClick={() => set("logo", undefined)}>
                    <Trash2 size={14} /> Quitar
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre del gimnasio">
              <Input value={draft.name} onChange={(event) => set("name", event.target.value)} />
            </Field>
            <Field label="CIF/NIF">
              <Input value={draft.taxId} onChange={(event) => set("taxId", event.target.value)} />
            </Field>
            <Field label="Capacidad máxima de personas">
              <Input
                type="number"
                min={1}
                value={draft.capacity}
                onChange={(event) => set("capacity", Number(event.target.value))}
              />
            </Field>
            <Field label="Ciudad">
              <Input value={draft.city} onChange={(event) => set("city", event.target.value)} />
            </Field>
            <Field label="Dirección">
              <Input value={draft.address} onChange={(event) => set("address", event.target.value)} />
            </Field>
            <Field label="Código postal">
              <Input value={draft.postalCode} onChange={(event) => set("postalCode", event.target.value)} />
            </Field>
            <Field label="Teléfono">
              <Input value={draft.phone} onChange={(event) => set("phone", event.target.value)} />
            </Field>
            <Field label="Email de contacto">
              <Input type="email" value={draft.email} onChange={(event) => set("email", event.target.value)} />
            </Field>
          </div>

          <div className="border-t border-gray-100 pt-4 dark:border-white/10">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-stadio-gray">
              Configuración regional
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Zona horaria">
                <Select value={draft.timezone} onChange={(event) => set("timezone", event.target.value)}>
                  {TIMEZONES.map((timezone) => (
                    <option key={timezone.value} value={timezone.value}>
                      {timezone.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Idioma predeterminado">
                <Select
                  value={draft.language}
                  onChange={(event) => set("language", event.target.value as GymSettings["language"])}
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </Select>
              </Field>
              <Field label="Moneda">
                <Select
                  value={draft.currency}
                  onChange={(event) => set("currency", event.target.value as GymSettings["currency"])}
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency.value} value={currency.value}>
                      {currency.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>

          {errors.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-stadio-red dark:border-red-900/50 dark:bg-red-950/30">
              <p className="font-bold">No se han guardado los cambios:</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {errors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {dirty ? (
                <Badge variant="warning" dot>Cambios sin guardar</Badge>
              ) : (
                <span className="text-xs text-stadio-gray dark:text-white/40">Sin cambios pendientes</span>
              )}
            </div>
            <Button onClick={save}><Save size={16} /> GUARDAR CAMBIOS</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
