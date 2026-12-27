import { useState } from "react";
import { Bell, Mail, Save, Smartphone, MonitorSmartphone } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Field, Select } from "../Input";
import { ToggleSwitch } from "../ToggleSwitch";
import { useToast } from "../../hooks/useToast";
import {
  LEAD_OPTIONS,
  NOTIFICATION_CHANNELS,
  updateNotificationSettings,
  useNotificationSettings,
  type NotificationChannel,
  type NotificationRule,
} from "../../features/settings/notificationSettings";
import { useIntegrations } from "../../features/settings/integrationSettings";
import { appendAudit } from "../../features/settings/auditLog";

const CHANNEL_ICONS: Record<NotificationChannel, typeof Mail> = {
  email: Mail,
  push: Smartphone,
  inApp: MonitorSmartphone,
};

function channelAvailable(
  channel: NotificationChannel,
  integrationStatus: (id: "email" | "push") => boolean
): boolean {
  if (channel === "email") return integrationStatus("email");
  if (channel === "push") return integrationStatus("push");
  return true;
}

export function NotificationsSettings() {
  const rules = useNotificationSettings();
  const integrations = useIntegrations();
  const { notify } = useToast();
  const [draft, setDraft] = useState<NotificationRule[]>(() =>
    rules.map((rule) => ({ ...rule, channels: { ...rule.channels } }))
  );
  const [errors, setErrors] = useState<string[]>([]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(rules);

  const isConfigured = (id: "email" | "push") =>
    integrations.find((integration) => integration.id === id)?.status === "connected";

  const updateRule = (id: string, patch: Partial<NotificationRule>) => {
    setDraft((current) =>
      current.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule))
    );
  };

  const updateChannel = (id: string, channel: NotificationChannel, value: boolean) => {
    setDraft((current) =>
      current.map((rule) =>
        rule.id === id
          ? { ...rule, channels: { ...rule.channels, [channel]: value } }
          : rule
      )
    );
  };

  const save = () => {
    const nextErrors: string[] = [];
    for (const rule of draft) {
      if (!rule.enabled) continue;
      const selected = Object.entries(rule.channels).filter(([, value]) => value);
      if (selected.length === 0) {
        nextErrors.push(`${rule.label}: selecciona al menos un canal.`);
      }
    }
    setErrors(nextErrors);
    if (nextErrors.length > 0) {
      notify("Revisa los canales de las notificaciones activas.", "error");
      return;
    }
    updateNotificationSettings(draft);
    appendAudit("Notificaciones", "Actualización de las preferencias de notificaciones.", "Notificaciones");
    notify("Preferencias de notificaciones guardadas", "success");
  };

  return (
    <Card>
      <CardHeader
        title="Notificaciones"
        subtitle="Reglas generales de avisos para clientes y empleados"
        action={<Bell size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-4">
        <div className="rounded-xl border border-amber-200 bg-stadio-amber-bg p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          El canal interno está disponible en esta demo. Email y push requieren una integración
          verificada por el backend; no se simula ningún envío.
        </div>

        <div className="space-y-3">
          {draft.map((rule) => (
            <div key={rule.id} className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{rule.label}</p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">{rule.description}</p>
                </div>
                <ToggleSwitch
                  checked={rule.enabled}
                  onChange={() => updateRule(rule.id, { enabled: !rule.enabled })}
                  label={`Activar ${rule.label}`}
                />
              </div>

              {rule.enabled && (
                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-3 dark:border-white/10">
                  {rule.leadMinutes !== null && (
                    <Field label="Antelación">
                      <Select
                        value={String(rule.leadMinutes)}
                        onChange={(event) => updateRule(rule.id, { leadMinutes: Number(event.target.value) })}
                        className="w-40"
                      >
                        {LEAD_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Canales</p>
                    <div className="flex flex-wrap gap-1.5">
                      {NOTIFICATION_CHANNELS.map((channel) => {
                        const Icon = CHANNEL_ICONS[channel.id];
                        const available = channelAvailable(channel.id, isConfigured);
                        return (
                          <button
                            key={channel.id}
                            type="button"
                            disabled={!available || !rule.enabled}
                            onClick={() => updateChannel(rule.id, channel.id, !rule.channels[channel.id])}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                              rule.channels[channel.id] && available
                                ? "border-stadio-red bg-stadio-red/10 text-stadio-red"
                                : "border-gray-200 text-stadio-gray-dark dark:border-white/15 dark:text-white/60"
                            }`}
                            title={available ? channel.description : `${channel.description}. Sin integrar.`}
                          >
                            <Icon size={13} />
                            {channel.label}
                            {!available && <span className="text-[10px]">· sin integrar</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {errors.length > 0 && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-stadio-red dark:border-red-900/50 dark:bg-red-950/30">
            {errors.map((error) => <p key={error}>{error}</p>)}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          {dirty ? <Badge variant="warning" dot>Cambios sin guardar</Badge> : <span className="text-xs text-stadio-gray dark:text-white/40">Sin cambios pendientes</span>}
          <Button onClick={save}><Save size={16} /> GUARDAR CAMBIOS</Button>
        </div>
      </CardBody>
    </Card>
  );
}
