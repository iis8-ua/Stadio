import { useState } from "react";
import { AppWindow, Mail, Plug, Settings2, Smartphone } from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardBody, CardHeader } from "./Card";
import { Field, Input } from "./Input";
import { Modal } from "./Modal";
import { useToast } from "../hooks/useToast";
import {
  saveIntegrationFields,
  useIntegrations,
  type Integration,
  type IntegrationStatus,
} from "../features/settings/integrationSettings";
import { appendAudit } from "../features/settings/auditLog";

const ICONS: Record<Integration["id"], typeof Mail> = {
  email: Mail,
  push: Smartphone,
  app: AppWindow,
};

const STATUS_LABELS: Record<IntegrationStatus, string> = {
  connected: "Conectado",
  disconnected: "Sin conectar",
  error: "Error de conexión",
  incomplete: "Configuración incompleta",
};

const STATUS_VARIANTS: Record<IntegrationStatus, "success" | "neutral" | "error" | "warning"> = {
  connected: "success",
  disconnected: "neutral",
  error: "error",
  incomplete: "warning",
};

function dateLabel(iso: string | undefined): string {
  if (!iso) return "Nunca";
  return new Date(iso).toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function IntegrationsSettings() {
  const integrations = useIntegrations();
  const { notify } = useToast();
  const [configId, setConfigId] = useState<Integration["id"] | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const configuring = integrations.find((integration) => integration.id === configId) ?? null;

  const openConfig = (integration: Integration) => {
    setConfigId(integration.id);
    setDraft(Object.fromEntries(integration.fields.map((field) => [field.key, field.value])));
  };

  const closeConfig = () => {
    setConfigId(null);
    setDraft({});
  };

  const save = () => {
    if (!configuring) return;
    saveIntegrationFields(configuring.id, draft);
    appendAudit(
      "Integraciones",
      `Configuración actualizada de ${configuring.name}.`,
      configuring.name
    );
    notify("Configuración guardada. La conexión se verificará en el backend.", "success");
    closeConfig();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Integraciones"
          subtitle="Servicios externos de comunicación y aplicaciones"
          action={<Plug size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-5">
          <div className="rounded-xl border border-blue-200 bg-stadio-blue-bg p-3 text-xs text-stadio-blue dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
            Las credenciales privadas no se muestran ni se almacenan en el frontend. La
            verificación y la prueba de conexión se habilitarán cuando el backend exponga
            los endpoints correspondientes.
          </div>

          {(["Comunicación", "Aplicaciones"] as const).map((category) => (
            <div key={category} className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">{category}</p>
              {integrations.filter((integration) => integration.category === category).map((integration) => {
                const Icon = ICONS[integration.id];
                return (
                  <div key={integration.id} className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                          <Icon size={17} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-stadio-black dark:text-white">{integration.name}</p>
                          <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">{integration.description}</p>
                        </div>
                      </div>
                      <Badge variant={STATUS_VARIANTS[integration.status]} dot>
                        {STATUS_LABELS[integration.status]}
                      </Badge>
                    </div>

                    <div className="mt-3 grid gap-2 text-xs text-stadio-gray sm:grid-cols-2">
                      <p>Última sincronización: <span className="font-semibold text-stadio-gray-dark dark:text-white/70">{dateLabel(integration.lastSync)}</span></p>
                      <p>Última configuración: <span className="font-semibold text-stadio-gray-dark dark:text-white/70">{dateLabel(integration.lastConfiguredAt)}</span></p>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
                      <p className="text-[11px] text-stadio-gray dark:text-white/40">
                        {integration.testSupported
                          ? "La prueba de conexión está disponible."
                          : "Prueba de conexión pendiente de soporte backend."}
                      </p>
                      <Button variant="secondary" size="sm" onClick={() => openConfig(integration)}>
                        <Settings2 size={14} /> Configurar
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </CardBody>
      </Card>

      <Modal
        open={configuring !== null}
        onClose={closeConfig}
        title={configuring ? `Configurar · ${configuring.name}` : "Configurar integración"}
      >
        {configuring && (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Introduce parámetros no sensibles. Las claves privadas deben gestionarse en el
              servidor y nunca se guardan en el navegador.
            </p>
            {configuring.fields.map((field) => (
              <Field key={field.key} label={field.label}>
                <Input
                  value={draft[field.key] ?? ""}
                  placeholder={field.placeholder}
                  onChange={(event) => setDraft((current) => ({ ...current, [field.key]: event.target.value }))}
                />
              </Field>
            ))}
            <div className="rounded-lg bg-stadio-gray-light p-2.5 text-[11px] text-stadio-gray-dark dark:bg-white/5 dark:text-white/50">
              Guardar esta configuración no marca la integración como conectada. El estado real
              solo puede confirmarlo el backend.
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="ghost" onClick={closeConfig}>Cancelar</Button>
              <Button onClick={save}>Guardar configuración</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
