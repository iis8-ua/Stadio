import { useState } from "react";
import {
  Copy,
  Fingerprint,
  Save,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardBody, CardHeader } from "./Card";
import { Confirmation } from "./Confirmation";
import { Field, Input, Select } from "./Input";
import { Modal } from "./Modal";
import { ToggleSwitch } from "./ToggleSwitch";
import { useToast } from "../hooks/useToast";
import {
  setTwoFactorEnabled,
  updateSecuritySettings,
  useSecuritySettings,
  type PasswordPolicy,
} from "../features/settings/securitySettings";
import { appendAudit } from "../features/settings/auditLog";
import { AuditLogPanel } from "./settings/AuditLogPanel";

type PendingAction =
  | { kind: "toggleTwoFactor"; value: boolean }
  | null;

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRecoveryCodes(): string[] {
  return Array.from({ length: 8 }, () => {
    const bytes = new Uint32Array(8);
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      crypto.getRandomValues(bytes);
    }
    const characters = Array.from(bytes, (value, index) =>
      index < 8 ? CODE_CHARS[value % CODE_CHARS.length] : ""
    ).join("");
    return `${characters.slice(0, 4)}-${characters.slice(4, 8)}`;
  });
}

export function SecuritySettings() {
  const security = useSecuritySettings();
  const { notify } = useToast();
  const [policy, setPolicy] = useState<PasswordPolicy>({ ...security.passwordPolicy });
  const [autoLogout, setAutoLogout] = useState(String(security.autoLogoutMinutes));
  const [pending, setPending] = useState<PendingAction>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [recoveryOpen, setRecoveryOpen] = useState(false);

  const dirty =
    JSON.stringify(policy) !== JSON.stringify(security.passwordPolicy) ||
    Number(autoLogout) !== security.autoLogoutMinutes;

  const updatePolicy = (patch: Partial<PasswordPolicy>) => {
    setPolicy((current) => ({ ...current, ...patch }));
  };

  const savePolicy = () => {
    if (!Number.isFinite(policy.minLength) || policy.minLength < 8 || policy.minLength > 64) {
      notify("La longitud mínima debe estar entre 8 y 64 caracteres.", "error");
      return;
    }
    updateSecuritySettings({ passwordPolicy: policy, autoLogoutMinutes: Number(autoLogout) });
    appendAudit("Seguridad", "Actualización de la política de contraseñas y cierre de sesión.", "Política de seguridad");
    notify("Política de seguridad guardada", "success");
  };

  const confirmPending = () => {
    if (!pending) return;
    if (pending.kind === "toggleTwoFactor") {
      setTwoFactorEnabled(pending.value);
      appendAudit(
        "Seguridad",
        `${pending.value ? "Activación" : "Desactivación"} de la verificación en dos pasos.`,
        "Verificación en dos pasos"
      );
      notify(
        pending.value ? "Verificación en dos pasos activada" : "Verificación en dos pasos desactivada",
        pending.value ? "success" : "info"
      );
    }
    setPending(null);
  };

  const openRecovery = () => {
    setRecoveryCodes(generateRecoveryCodes());
    setRecoveryOpen(true);
  };

  const closeRecovery = () => {
    setRecoveryOpen(false);
    setRecoveryCodes([]);
  };

  const regenerateRecovery = () => {
    setRecoveryCodes(generateRecoveryCodes());
    notify("Nuevos códigos generados; los anteriores quedan invalidados.", "success");
  };

  const copyCodes = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
      notify("Códigos copiados al portapapeles", "success");
    } catch {
      notify("No se pudo copiar automáticamente.", "error");
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Verificación en dos pasos"
            subtitle="Protección adicional al iniciar sesión"
            action={<Fingerprint size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  {security.twoFactorEnabled ? "Verificación activa" : "Verificación desactivada"}
                </p>
                <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                  {security.twoFactorEnabled
                    ? "Se solicita un código adicional al iniciar sesión."
                    : "La cuenta está protegida únicamente por contraseña."}
                </p>
              </div>
              <ToggleSwitch
                checked={security.twoFactorEnabled}
                onChange={() =>
                  setPending({ kind: "toggleTwoFactor", value: !security.twoFactorEnabled })
                }
                label="Verificación en dos pasos"
              />
            </div>

            {security.twoFactorEnabled && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">Códigos de recuperación</p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                    Se muestran una única vez. Al regenerarlos, los anteriores dejan de ser válidos.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={openRecovery}>
                  Generar nuevos
                </Button>
              </div>
            )}

          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Política de contraseñas"
            subtitle="Requisitos mínimos para las cuentas"
            action={<ShieldCheck size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-4">
            <Field label="Longitud mínima (8-64 caracteres)">
              <Input
                type="number"
                min={8}
                max={64}
                value={policy.minLength}
                onChange={(event) => updatePolicy({ minLength: Number(event.target.value) })}
              />
            </Field>
            <div className="space-y-2">
              {[
                { key: "requireMixedCase" as const, label: "Exigir mayúsculas y minúsculas" },
                { key: "requireNumbers" as const, label: "Exigir al menos un número" },
                { key: "requireSymbols" as const, label: "Exigir al menos un símbolo" },
              ].map((rule) => (
                <div key={rule.key} className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 p-3 dark:border-white/10">
                  <span className="text-xs text-stadio-gray-dark dark:text-white/60">{rule.label}</span>
                  <ToggleSwitch
                    checked={policy[rule.key]}
                    onChange={() => updatePolicy({ [rule.key]: !policy[rule.key] })}
                    label={rule.label}
                  />
                </div>
              ))}
            </div>
            <Field label="Cierre de sesión automático">
              <Select value={autoLogout} onChange={(event) => setAutoLogout(event.target.value)}>
                <option value="15">15 minutos</option>
                <option value="30">30 minutos</option>
                <option value="60">1 hora</option>
                <option value="120">2 horas</option>
                <option value="0">Nunca</option>
              </Select>
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {dirty ? <Badge variant="warning" dot>Cambios sin guardar</Badge> : <span className="text-xs text-stadio-gray">Sin cambios</span>}
              <Button onClick={savePolicy}><Save size={15} /> GUARDAR POLÍTICA</Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <AuditLogPanel />

      <Confirmation
        open={pending !== null}
        title={
          pending?.value
            ? "Activar verificación en dos pasos"
            : "Desactivar verificación en dos pasos"
        }
        message={
          pending?.value
            ? "Se solicitará un código adicional en los próximos inicios de sesión."
            : "La cuenta quedará protegida únicamente por contraseña. Esta acción requiere confirmación."
        }
        confirmLabel={pending?.value ? "Confirmar" : "Desactivar"}
        danger={Boolean(pending && !pending.value)}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
      />

      <Modal open={recoveryOpen} onClose={closeRecovery} title="Códigos de recuperación">
        <div className="space-y-3">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Guarda estos códigos en un lugar seguro. Solo se muestran ahora; al cerrar esta
            ventana no podrás volver a consultarlos.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {recoveryCodes.map((code) => (
              <code
                key={code}
                className="rounded-lg border border-gray-100 bg-stadio-gray-light px-3 py-2 text-center text-xs font-bold text-stadio-black dark:border-white/10 dark:bg-white/5 dark:text-white"
              >
                {code}
              </code>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" className="flex-1" onClick={copyCodes}>
              <Copy size={14} /> COPIAR
            </Button>
            <Button variant="secondary" className="flex-1" onClick={regenerateRecovery}>
              REGENERAR
            </Button>
            <Button className="flex-1" onClick={closeRecovery}>HECHO</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
