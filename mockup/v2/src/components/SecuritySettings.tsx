import { useState } from "react";
import {
  Copy,
  Fingerprint,
  KeyRound,
  LogOut,
  Monitor,
  Save,
  ShieldCheck,
  Smartphone,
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
  closeOtherSessions,
  closeSession,
  setTwoFactorEnabled,
  updateSecuritySettings,
  useActiveSessions,
  useSecuritySettings,
  validatePassword,
  type PasswordPolicy,
} from "../features/settings/securitySettings";
import { appendAudit } from "../features/settings/auditLog";
import { AuditLogPanel } from "./settings/AuditLogPanel";

type PendingAction =
  | { kind: "toggleTwoFactor"; value: boolean }
  | { kind: "closeSession"; id: string; label: string }
  | { kind: "closeOthers" }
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

function relativeActivity(iso: string): string {
  const diffMinutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMinutes < 2) return "Ahora mismo";
  if (diffMinutes < 60) return `Hace ${diffMinutes} min`;
  const hours = Math.round(diffMinutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  return `Hace ${Math.round(hours / 24)} días`;
}

export function SecuritySettings() {
  const security = useSecuritySettings();
  const sessions = useActiveSessions();
  const { notify } = useToast();
  const [policy, setPolicy] = useState<PasswordPolicy>({ ...security.passwordPolicy });
  const [autoLogout, setAutoLogout] = useState(String(security.autoLogoutMinutes));
  const [pending, setPending] = useState<PendingAction>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [passwordError, setPasswordError] = useState("");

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
    if (pending.kind === "closeSession") {
      closeSession(pending.id);
      appendAudit("Seguridad", `Cierre de la sesión de ${pending.label}.`, pending.label);
      notify("Sesión cerrada", "info");
    }
    if (pending.kind === "closeOthers") {
      closeOtherSessions();
      appendAudit("Seguridad", "Cierre de todas las sesiones excepto la actual.", "Sesiones activas");
      notify("Sesiones restantes cerradas", "info");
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

  const savePassword = () => {
    if (!passwords.current) {
      setPasswordError("Introduce la contraseña actual.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError("Las contraseñas nuevas no coinciden.");
      return;
    }
    const error = validatePassword(passwords.next, security.passwordPolicy);
    if (error) {
      setPasswordError(error);
      return;
    }
    setPasswordError("");
    setPasswordOpen(false);
    setPasswords({ current: "", next: "", confirm: "" });
    appendAudit("Seguridad", "Validación de un cambio de contraseña según la política actual.", "Contraseña");
    notify("Contraseña validada según la política actual. El cambio real requiere backend.", "info");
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
                  <KeyRound size={14} /> GENERAR NUEVOS
                </Button>
              </div>
            )}

            <Button variant="secondary" className="w-full" onClick={() => setPasswordOpen(true)}>
              <KeyRound size={16} /> Cambiar contraseña
            </Button>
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

      <Card>
        <CardHeader
          title="Sesiones activas"
          subtitle={`${sessions.length} ${sessions.length === 1 ? "sesión" : "sesiones"}`}
          action={
            sessions.some((session) => !session.current) ? (
              <Button variant="ghost" size="sm" onClick={() => setPending({ kind: "closeOthers" })}>
                <LogOut size={14} /> Cerrar las demás
              </Button>
            ) : undefined
          }
        />
        <CardBody className="space-y-2">
          {sessions.map((session) => {
            const Icon = session.operatingSystem === "iOS" ? Smartphone : Monitor;
            return (
              <div key={session.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-gray-light text-stadio-gray-dark dark:bg-white/10 dark:text-white/60">
                  <Icon size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-stadio-black dark:text-white">
                    {session.browser} · {session.operatingSystem}
                    {session.current && <Badge variant="success" dot>Actual</Badge>}
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray">
                    {session.location} · {relativeActivity(session.lastActivity)}
                  </p>
                </div>
                {!session.current && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setPending({
                        kind: "closeSession",
                        id: session.id,
                        label: `${session.browser} · ${session.operatingSystem}`,
                      })
                    }
                  >
                    Cerrar
                  </Button>
                )}
              </div>
            );
          })}
        </CardBody>
      </Card>

      <AuditLogPanel />

      <Confirmation
        open={pending !== null}
        title={
          pending?.kind === "toggleTwoFactor"
            ? pending.value
              ? "Activar verificación en dos pasos"
              : "Desactivar verificación en dos pasos"
            : pending?.kind === "closeOthers"
              ? "Cerrar las demás sesiones"
              : "Cerrar sesión"
        }
        message={
          pending?.kind === "toggleTwoFactor"
            ? pending.value
              ? "Se solicitará un código adicional en los próximos inicios de sesión."
              : "La cuenta quedará protegida únicamente por contraseña. Esta acción requiere confirmación."
            : pending?.kind === "closeOthers"
              ? "Se cerrarán todas las sesiones excepto la actual."
              : "La sesión seleccionada se cerrará inmediatamente."
        }
        confirmLabel={pending?.kind === "toggleTwoFactor" && !pending.value ? "Desactivar" : "Confirmar"}
        danger={pending?.kind === "toggleTwoFactor" ? !pending.value : true}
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

      <Modal open={passwordOpen} onClose={() => { setPasswordOpen(false); setPasswordError(""); }} title="Cambiar contraseña">
        <div className="space-y-3">
          <p className="text-xs text-stadio-gray dark:text-white/50">
            La contraseña debe cumplir la política configurada. En producción el cambio se
            enviará y verificará en el backend.
          </p>
          <Field label="Contraseña actual">
            <Input
              type="password"
              value={passwords.current}
              onChange={(event) => setPasswords((current) => ({ ...current, current: event.target.value }))}
            />
          </Field>
          <Field label="Nueva contraseña">
            <Input
              type="password"
              value={passwords.next}
              onChange={(event) => setPasswords((current) => ({ ...current, next: event.target.value }))}
            />
          </Field>
          <Field label="Repetir nueva contraseña">
            <Input
              type="password"
              value={passwords.confirm}
              onChange={(event) => setPasswords((current) => ({ ...current, confirm: event.target.value }))}
            />
          </Field>
          {passwordError && <p className="text-xs font-semibold text-stadio-red">{passwordError}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" onClick={() => { setPasswordOpen(false); setPasswordError(""); }}>Cancelar</Button>
            <Button onClick={savePassword}>VALIDAR Y GUARDAR</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
