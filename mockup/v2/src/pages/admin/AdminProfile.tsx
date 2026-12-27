import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  Lock,
  Mail,
  Palette,
  Pencil,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { Modal } from "../../components/Modal";
import { Field, Input, Select } from "../../components/Input";
import { AvatarUpload } from "../../components/AvatarUpload";
import { ProfileView } from "../../components/ProfileView";
import { clients, users } from "../../data/users";
import { employees } from "../../data/employees";
import { resolveGymClasses, classTypes, classSessions, dateToKey } from "../../data/classes";
import { useAdminBookings } from "../../data/adminBookings";
import { useFacilityReservations } from "../../features/facilities/reservations";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import { useIncidentState } from "../../features/facilities/facilitiesStore";
import { useAuditLog, appendAudit } from "../../features/settings/auditLog";
import {
  useActiveSessions,
  useSecuritySettings,
  validatePassword,
} from "../../features/settings/securitySettings";
import { usePreferences, updatePreferences, type Language } from "../../features/settings/preferences";
import { useUserProfile, updateUserProfile, type UserProfileData } from "../../features/profile/userProfile";
import { useToast } from "../../hooks/useToast";
import { useTheme, type ThemeMode } from "../../hooks/useTheme";



const THEMES: { id: ThemeMode; label: string }[] = [
  { id: "light", label: "Claro" },
  { id: "dark", label: "Oscuro" },
  { id: "system", label: "Sistema" },
];

const LANGUAGE_LABELS: Record<Language, string> = {
  es: "Español",
  en: "English",
};

function fullName(profile: UserProfileData, fallback: string): string {
  const name = profile.name.trim();
  const lastName = profile.lastName?.trim() ?? "";
  if (!name && !lastName) return fallback;
  return `${name} ${lastName}`.trim();
}

function initialsFor(profile: UserProfileData, fallback: string): string {
  const name = fullName(profile, fallback);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0]?.[0] ?? ""}${parts[parts.length - 1]?.[0] ?? ""}`.toUpperCase();
}

function formatDateTime(iso: string): string {
  if (!iso) return "No disponible";
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) return "No disponible";
  return value.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminProfile() {
  const admin = users.find((user) => user.role === "admin")!;
  const profile = useUserProfile("admin");
  const security = useSecuritySettings();
  const sessions = useActiveSessions();
  const preferences = usePreferences();
  const { mode, setMode } = useTheme();
  const { notify } = useToast();
  const audit = useAuditLog();
  const adminBookings = useAdminBookings();
  const facilityReservations = useFacilityReservations();
  const sportsReservations = useSportsReservations();
  const incidents = useIncidentState();

  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<UserProfileData>(profile);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState({ current: "", next: "", confirm: "" });
  const [passwordError, setPasswordError] = useState("");

  const todayKey = dateToKey(new Date());
  const todayClassesCount = resolveGymClasses(classTypes, classSessions).filter(
    (session) => session.date === todayKey
  ).length;
  const todayClassBookings = adminBookings.filter(
    (booking) => booking.date === todayKey && booking.status !== "Cancelada"
  ).length;
  const todayFacilityReservations = facilityReservations.filter(
    (reservation) => reservation.date === todayKey && reservation.status !== "cancelled"
  ).length;
  const todaySportsReservations = sportsReservations.filter(
    (reservation) => reservation.date === todayKey
  ).length;
  const reservationsToday =
    todayClassBookings + todayFacilityReservations + todaySportsReservations;
  const openIncidents = incidents.filter((incident) => incident.status !== "Resuelta").length;

  const displayedName = fullName(profile, admin.name);
  const namesForAudit = new Set([admin.name, profile.name, displayedName, "Laura"]);
  const recentActivity = audit.filter((entry) => namesForAudit.has(entry.user)).slice(0, 6);

  const openEdit = () => {
    setDraft(profile);
    setFormErrors({});
    setPassword({ current: "", next: "", confirm: "" });
    setPasswordError("");
    setShowPassword(false);
    setEditOpen(true);
  };

  const closeEdit = () => {
    setEditOpen(false);
    setPassword({ current: "", next: "", confirm: "" });
    setPasswordError("");
    setShowPassword(false);
  };

  const updateDraft = (patch: Partial<UserProfileData>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setFormErrors({});
  };

  const validateProfile = (): boolean => {
    const errors: Record<string, string> = {};
    if (!draft.name.trim()) errors.name = "El nombre es obligatorio.";
    if (!draft.email.trim()) errors.email = "El correo electrónico es obligatorio.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      errors.email = "Introduce un correo electrónico válido.";
    }
    if (!draft.phone.trim()) errors.phone = "El teléfono es obligatorio.";
    else if (!/^[+\d\s()-]{9,20}$/.test(draft.phone.trim())) {
      errors.phone = "Introduce un teléfono válido.";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const saveProfile = () => {
    if (!validateProfile()) {
      notify("Revisa los campos marcados antes de guardar.", "error");
      return;
    }
    const emailChanged = draft.email.trim().toLowerCase() !== profile.email.trim().toLowerCase();
    const next = {
      name: draft.name.trim(),
      lastName: draft.lastName?.trim() ?? "",
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      avatar: draft.avatar,
    };
    updateUserProfile("admin", next);
    appendAudit("Perfil", "Actualización de los datos personales del perfil.", "Perfil de administración", displayedName);
    setDraft((current) => ({ ...current, ...next }));
    closeEdit();
    notify(
      emailChanged
        ? "Perfil actualizado. La verificación del nuevo correo queda pendiente del backend."
        : "Perfil actualizado correctamente",
      "success"
    );
  };

  const changePassword = () => {
    setPasswordError("");
    if (!password.current) {
      setPasswordError("Introduce tu contraseña actual.");
      return;
    }
    if (!password.next || !password.confirm) {
      setPasswordError("Rellena la nueva contraseña y su confirmación.");
      return;
    }
    if (password.next !== password.confirm) {
      setPasswordError("Las dos contraseñas nuevas no coinciden.");
      return;
    }
    const policyError = validatePassword(password.next, security.passwordPolicy);
    if (policyError) {
      setPasswordError(policyError);
      return;
    }
    setPassword({ current: "", next: "", confirm: "" });
    appendAudit("Seguridad", "Validación de un cambio de contraseña desde el perfil.", "Contraseña", displayedName);
    notify("Contraseña validada según la política actual. El cambio real requiere backend.", "info");
  };

  const changeTheme = (next: ThemeMode) => {
    setMode(next);
    notify(`Tema ${THEMES.find((theme) => theme.id === next)?.label.toLowerCase()} aplicado`, "info");
  };

  const changeLanguage = (language: Language) => {
    updatePreferences({ language });
    appendAudit("Preferencias", `Idioma personal cambiado a ${LANGUAGE_LABELS[language]}.`, "Perfil", displayedName);
    notify("Preferencia de idioma guardada", "success");
  };

  return (
    <>
      <ProfileView
        initials={initialsFor(profile, admin.initials)}
        avatar={profile.avatar}
        onAvatarSelect={(dataUrl) => {
          updateUserProfile("admin", { avatar: dataUrl });
          appendAudit("Perfil", "Actualización de la foto de perfil.", "Perfil de administración", displayedName);
          notify("Foto de perfil actualizada");
        }}
        onAvatarRemove={() => {
          updateUserProfile("admin", { avatar: undefined });
          appendAudit("Perfil", "Eliminación de la foto de perfil.", "Perfil de administración", displayedName);
          notify("Foto de perfil eliminada", "info");
        }}
        onAvatarError={(message) => notify(message, "error")}
        name={displayedName}
        badges={<Badge variant="success" dot>Administradora</Badge>}
        statsTitle="RESUMEN DE ACTIVIDAD"
        stats={[
          { value: String(clients.length), label: "clientes", hint: "Fichas registradas" },
          { value: String(employees.length), label: "empleados", hint: "Plantilla actual" },
          { value: String(todayClassesCount), label: "clases hoy", hint: "Sesiones programadas" },
          { value: String(reservationsToday), label: "reservas hoy", hint: "Clases, instalaciones y deportes" },
          { value: String(openIncidents), label: "incidencias abiertas", hint: "Pendientes de resolver" },
        ]}
        action={
          <Button variant="secondary" size="sm" onClick={openEdit}>
            <Pencil size={16} /> EDITAR PERFIL
          </Button>
        }
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="DATOS DE CONTACTO"
              action={
                <button type="button" onClick={openEdit} className="text-xs font-semibold text-stadio-red hover:underline">
                  Editar
                </button>
              }
            />
            <CardBody className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail size={16} className="text-stadio-red" />
                <span className="break-all text-stadio-gray-dark dark:text-white/70">{profile.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone size={16} className="text-stadio-red" />
                <span className="text-stadio-gray-dark dark:text-white/70">{profile.phone || "No disponible"}</span>
              </div>
              <p className="pt-1 text-xs text-stadio-gray dark:text-white/40">
                La dirección del gimnasio se configura en Configuración → Datos del gimnasio.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="SEGURIDAD DE LA CUENTA" action={<ShieldCheck size={18} className="text-stadio-gray" />} />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-stadio-gray-dark dark:text-white/70">Verificación en dos pasos</span>
                <Badge variant={security.twoFactorEnabled ? "success" : "neutral"} dot>
                  {security.twoFactorEnabled ? "Activada" : "Desactivada"}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-stadio-gray-dark dark:text-white/70">Último inicio de sesión</span>
                <span className="text-right text-xs text-stadio-gray">{formatDateTime(security.lastLoginAt ?? "")}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-stadio-gray-dark dark:text-white/70">Sesiones activas</span>
                <Badge variant="neutral">{sessions.length}</Badge>
              </div>
              <Link
                to="/admin/settings#security"
                className="inline-flex items-center gap-1 text-xs font-semibold text-stadio-red hover:underline"
              >
                Gestionar seguridad <ArrowRight size={13} />
              </Link>
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader
              title="PREFERENCIAS PERSONALES"
              subtitle="Solo afectan a tu cuenta en este dispositivo"
              action={<Palette size={18} className="text-stadio-gray" />}
            />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">Apariencia</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => changeTheme(theme.id)}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                        mode === theme.id
                          ? "border-stadio-red bg-stadio-red/10 text-stadio-red"
                          : "border-gray-200 text-stadio-gray-dark hover:bg-stadio-gray-light dark:border-white/15 dark:text-white/60 dark:hover:bg-white/10"
                      }`}
                    >
                      {theme.label}
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Idioma">
                <div className="flex items-center gap-2">
                  <Globe2 size={16} className="text-stadio-gray" />
                  <Select
                    value={preferences.language}
                    onChange={(event) => changeLanguage(event.target.value as Language)}
                  >
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </Select>
                </div>
              </Field>
            </CardBody>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader
              title="ACTIVIDAD RECIENTE"
              subtitle="Últimas acciones administrativas de tu cuenta"
              action={
                <Link to="/admin/settings#security" className="inline-flex items-center gap-1 text-xs font-semibold text-stadio-red hover:underline">
                  Ver registro completo <ArrowRight size={13} />
                </Link>
              }
            />
            <CardBody className="space-y-2">
              {recentActivity.length === 0 ? (
                <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
                  Todavía no hay actividad registrada para este usuario.
                </p>
              ) : (
                recentActivity.map((entry) => (
                  <div key={entry.id} className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="neutral">{entry.action}</Badge>
                        <span className="text-[11px] text-stadio-gray">{entry.entity}</span>
                      </div>
                      <p className="mt-1 text-sm text-stadio-gray-dark dark:text-white/70">{entry.detail}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-stadio-gray">{formatDateTime(entry.at)}</span>
                  </div>
                ))
              )}
            </CardBody>
          </Card>

        </div>
      </ProfileView>

      <Modal open={editOpen} onClose={closeEdit} title="Editar perfil">
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
            <AvatarUpload
              initials={initialsFor(draft, admin.initials)}
              src={draft.avatar}
              size="lg"
              onSelect={(dataUrl) => updateDraft({ avatar: dataUrl })}
              onRemove={() => updateDraft({ avatar: undefined })}
              onError={(message) => notify(message, "error")}
            />
            <div>
              <p className="text-sm font-bold text-stadio-black dark:text-white">Foto de perfil</p>
              <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                Haz clic en el avatar para subir una imagen de hasta 2 MB.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nombre">
              <Input value={draft.name} onChange={(event) => updateDraft({ name: event.target.value })} />
              {formErrors.name && <p className="mt-1 text-xs font-semibold text-stadio-red">{formErrors.name}</p>}
            </Field>
            <Field label="Apellidos">
              <Input value={draft.lastName ?? ""} onChange={(event) => updateDraft({ lastName: event.target.value })} />
            </Field>
            <Field label="Correo electrónico">
              <Input type="email" value={draft.email} onChange={(event) => updateDraft({ email: event.target.value })} />
              {formErrors.email && <p className="mt-1 text-xs font-semibold text-stadio-red">{formErrors.email}</p>}
            </Field>
            <Field label="Teléfono">
              <Input value={draft.phone} onChange={(event) => updateDraft({ phone: event.target.value })} />
              {formErrors.phone && <p className="mt-1 text-xs font-semibold text-stadio-red">{formErrors.phone}</p>}
            </Field>
          </div>

          <p className="text-xs text-stadio-gray dark:text-white/50">
            El rol y los permisos no se modifican desde el perfil. Se gestionan desde Configuración → Roles y permisos.
          </p>

          <Button className="w-full" onClick={saveProfile}>GUARDAR CAMBIOS</Button>

          <div className="space-y-3 border-t border-gray-100 pt-4 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Lock size={17} className="text-stadio-red" />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">Cambiar contraseña</p>
                <p className="text-xs text-stadio-gray dark:text-white/50">
                  La verificación de la contraseña actual se realizará en el backend.
                </p>
              </div>
            </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Contraseña actual">
              <Input
                type={showPassword ? "text" : "password"}
                value={password.current}
                onChange={(event) => setPassword((current) => ({ ...current, current: event.target.value }))}
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </Field>
            <Field label="Nueva contraseña">
              <Input
                type={showPassword ? "text" : "password"}
                value={password.next}
                onChange={(event) => setPassword((current) => ({ ...current, next: event.target.value }))}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </Field>
            <Field label="Confirmar nueva contraseña">
              <Input
                type={showPassword ? "text" : "password"}
                value={password.confirm}
                onChange={(event) => setPassword((current) => ({ ...current, confirm: event.target.value }))}
                placeholder="••••••••"
                autoComplete="new-password"
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="inline-flex items-center gap-1.5 text-xs text-stadio-gray transition-colors hover:text-stadio-black dark:hover:text-white"
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              {showPassword ? "Ocultar contraseñas" : "Mostrar contraseñas"}
            </button>
            <Button size="sm" onClick={changePassword}>
              <KeyRound size={14} /> CAMBIAR CONTRASEÑA
            </Button>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
            <Clock size={12} /> Mínimo {security.passwordPolicy.minLength} caracteres
            {security.passwordPolicy.requireMixedCase ? " · mayúsculas y minúsculas" : ""}
            {security.passwordPolicy.requireNumbers ? " · un número" : ""}
            {security.passwordPolicy.requireSymbols ? " · un símbolo" : ""}.
          </p>
          {passwordError && (
            <p className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30">
              {passwordError}
            </p>
          )}
          </div>
        </div>
      </Modal>
    </>
  );
}
