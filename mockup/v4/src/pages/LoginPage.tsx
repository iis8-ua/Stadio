import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Moon, Sun, User as UserIcon, ShieldCheck, Dumbbell, CalendarDays, Activity, Trophy, ChevronRight, Briefcase, Wrench } from "lucide-react";
import { Logo } from "../components/Logo";
import { Button } from "../components/Button";
import { Modal } from "../components/Modal";
import { Field, Input } from "../components/Input";
import { useAuth, homeForRole } from "../features/auth/authContext";
import type { LoginOptions } from "../features/auth/authContext";
import { employees, findEmployeeById } from "../data/employees";
import { verifyAccount } from "../features/accounts/accountsStore";
import { findClientById } from "../features/clients/clientsStore";
import {
  getTrainerRoles,
  TRAINER_PROFILE_DESCRIPTIONS,
  TRAINER_PROFILE_LABELS,
} from "../features/trainer/trainerProfiles";
import type { Role, TrainerProfile } from "../types";
import { useToast } from "../hooks/useToast";
import { useTheme } from "../hooks/useTheme";
import { recordLogin, useSecuritySettings } from "../features/settings/securitySettings";

const ROLE_ICONS: Record<TrainerProfile, typeof UserIcon> = {
  personal: Dumbbell,
  class_instructor: CalendarDays,
  fitness_instructor: Activity,
  sports_monitor: Trophy,
};

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [rolePicker, setRolePicker] = useState<{
    employeeId: string;
    employeeName: string;
    roles: TrainerProfile[];
    hasReception: boolean;
    hasMaintenance: boolean;
  } | null>(null);
  const { role, login } = useAuth();
  const security = useSecuritySettings();
  const { notify } = useToast();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  // Si ya hay sesión activa, se redirige al espacio del rol (RF-03).
  useEffect(() => {
    if (role) navigate(homeForRole(role), { replace: true });
  }, [role, navigate]);

  const [recoverOpen, setRecoverOpen] = useState(false);
  const [recoverStep, setRecoverStep] = useState<1 | 2>(1);
  const [recoverEmail, setRecoverEmail] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  const openRecover = () => {
    setRecoverEmail(email);
    setRecoverStep(1);
    setNewPass("");
    setConfirmPass("");
    setRecoverOpen(true);
  };

  const sendRecoverLink = () => {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recoverEmail.trim())) {
      notify("Introduce un correo válido", "warning");
      return;
    }
    notify("Te hemos enviado un enlace de recuperación a tu correo");
    setRecoverStep(2);
  };

  const resetPassword = () => {
    if (newPass.length < 6) {
      notify("La contraseña debe tener al menos 6 caracteres", "warning");
      return;
    }
    if (newPass !== confirmPass) {
      notify("Las contraseñas no coinciden", "warning");
      return;
    }
    setRecoverOpen(false);
    notify("Contraseña actualizada. Ya puedes iniciar sesión");
  };

  const completeLogin = (role: Role, options?: LoginOptions) => {
    recordLogin();
    login(role, options);
    if (role === "client") navigate("/client/dashboard");
    else if (role === "trainer") navigate("/trainer/dashboard");
    else if (role === "maintenance") navigate("/maintenance/incidents");
    else navigate("/admin/dashboard");
  };

  /**
   * Simula la respuesta del backend tras autenticar a un empleado:
   * si tiene varios roles docentes se le pregunta con cuál quiere entrar.
   */
  const startTrainerLogin = (employeeId: string, preselectedProfile?: TrainerProfile) => {
    const employee = findEmployeeById(employeeId);
    const roles = getTrainerRoles(employee);

    if (!employee || roles.length === 0) {
      notify("Este empleado no tiene roles del portal docente", "error");
      return;
    }

    if (preselectedProfile && roles.includes(preselectedProfile)) {
      completeLogin("trainer", {
        trainerEmployeeId: employeeId,
        trainerProfile: preselectedProfile,
      });
      return;
    }

    if (roles.length === 1) {
      completeLogin("trainer", {
        trainerEmployeeId: employeeId,
        trainerProfile: roles[0],
      });
      return;
    }

    setRolePicker({
      employeeId,
      employeeName: employee.name,
      roles,
      hasReception: false,
      hasMaintenance: false,
    });
  };

  /** Resuelve el portal de un empleado: recepción, mantenimiento, entrenador o selector. */
  const startEmployeeLogin = (employeeId: string, preselectedProfile?: TrainerProfile) => {
    const employee = findEmployeeById(employeeId);
    if (!employee) {
      notify("No se ha encontrado el empleado", "error");
      return;
    }
    const trainerRoles = getTrainerRoles(employee);
    const hasReception = employee.roles.includes("reception");
    const hasMaintenance = employee.roles.includes("maintenance");
    const portalCount =
      (hasReception ? 1 : 0) + (hasMaintenance ? 1 : 0) + (trainerRoles.length > 0 ? 1 : 0);

    if (portalCount === 0) {
      notify("Este empleado no tiene roles de acceso a la aplicación", "error");
      return;
    }
    if (portalCount === 1 && !hasReception && !hasMaintenance) {
      startTrainerLogin(employeeId, preselectedProfile);
      return;
    }
    if (portalCount === 1 && hasReception) {
      completeLogin("reception", { receptionEmployeeId: employeeId });
      return;
    }
    if (portalCount === 1 && hasMaintenance) {
      completeLogin("maintenance", { maintenanceEmployeeId: employeeId });
      return;
    }
    setRolePicker({
      employeeId,
      employeeName: employee.name,
      roles: trainerRoles,
      hasReception,
      hasMaintenance,
    });
  };

  const chooseRole = (profile: TrainerProfile) => {
    if (!rolePicker) return;
    const employeeId = rolePicker.employeeId;
    setRolePicker(null);
    completeLogin("trainer", { trainerEmployeeId: employeeId, trainerProfile: profile });
  };

  const chooseReception = () => {
    if (!rolePicker) return;
    const employeeId = rolePicker.employeeId;
    setRolePicker(null);
    completeLogin("reception", { receptionEmployeeId: employeeId });
  };

  const chooseMaintenance = () => {
    if (!rolePicker) return;
    const employeeId = rolePicker.employeeId;
    setRolePicker(null);
    completeLogin("maintenance", { maintenanceEmployeeId: employeeId });
  };

  // El administrador requiere un segundo factor (RF-96): se simula un código TOTP.
  const enterAs = (
    role: Role,
    options?: {
      trainerEmployeeId?: string;
      trainerProfile?: TrainerProfile;
      receptionEmployeeId?: string;
      maintenanceEmployeeId?: string;
    }
  ) => {
    if (role === "admin" && security.twoFactorEnabled) {
      setTwoFactorCode("");
      setTwoFactorOpen(true);
      return;
    }
    if (role === "trainer" && options?.trainerEmployeeId) {
      startTrainerLogin(options.trainerEmployeeId, options.trainerProfile);
      return;
    }
    completeLogin(role, options);
  };

  const confirmTwoFactor = () => {
    if (twoFactorCode.trim().length < 4) {
      notify("Introduce el código de verificación", "warning");
      return;
    }
    setTwoFactorOpen(false);
    completeLogin("admin");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      notify("Introduce tu correo electrónico", "warning");
      return;
    }
    if (!password) {
      notify("Introduce tu contraseña", "warning");
      return;
    }

    const verification = await verifyAccount(trimmedEmail, password);
    if (verification.ok) {
      const account = verification.account;
      if (account.kind === "client") {
        const client = findClientById(account.refId);
        if (!client) {
          notify("No se ha encontrado el cliente asociado a esta cuenta", "error");
          return;
        }
        if (client.status !== "active") {
          notify("La cuenta del cliente está desactivada", "error");
          return;
        }
        completeLogin("client", { clientId: client.id });
        return;
      }

      const employee = findEmployeeById(account.refId);
      if (!employee) {
        notify("No se ha encontrado el empleado asociado a esta cuenta", "error");
        return;
      }
      if (employee.status !== "Activo") {
        notify("La cuenta del empleado está desactivada", "error");
        return;
      }
      startEmployeeLogin(employee.id);
      return;
    }

    if (verification.code === "not_found") {
      // Compatibilidad con empleados de demostración sin cuenta creada todavía.
      const legacyEmployee = employees.find(
        (item) => item.email.toLowerCase() === trimmedEmail.toLowerCase()
      );
      if (legacyEmployee) {
        startEmployeeLogin(legacyEmployee.id);
        return;
      }
    }

    notify(verification.message, "error");
  };

  const demoButtons: {
    key: string;
    role: Role;
    trainerEmployeeId?: string;
    profile?: TrainerProfile;
    receptionEmployeeId?: string;
    maintenanceEmployeeId?: string;
    label: string;
    icon: typeof UserIcon;
  }[] = [
    { key: "client", role: "client", label: "Entrar como cliente", icon: UserIcon },
    {
      key: "trainer-multi",
      role: "trainer",
      trainerEmployeeId: "emp3",
      label: "Entrar como empleado multirol (Marta)",
      icon: CalendarDays,
    },
    {
      key: "trainer-personal",
      role: "trainer",
      trainerEmployeeId: "emp7",
      profile: "personal",
      label: "Entrar como entrenador personal",
      icon: Dumbbell,
    },
    {
      key: "trainer-class",
      role: "trainer",
      trainerEmployeeId: "emp3",
      profile: "class_instructor",
      label: "Entrar como instructor de clases",
      icon: CalendarDays,
    },
    {
      key: "trainer-fitness",
      role: "trainer",
      trainerEmployeeId: "emp11",
      profile: "fitness_instructor",
      label: "Entrar como instructor de fitness",
      icon: Activity,
    },
    {
      key: "trainer-sports",
      role: "trainer",
      trainerEmployeeId: "emp10",
      profile: "sports_monitor",
      label: "Entrar como monitor de pádel/tenis",
      icon: Trophy,
    },
    {
      key: "reception",
      role: "reception",
      receptionEmployeeId: "emp12",
      label: "Entrar como recepción",
      icon: Briefcase,
    },
    {
      key: "maintenance",
      role: "maintenance",
      maintenanceEmployeeId: "emp13",
      label: "Entrar como mantenimiento",
      icon: Wrench,
    },
    { key: "admin", role: "admin", label: "Entrar como administrador", icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-stadio-gray-light dark:bg-stadio-black relative flex">
      <button
        onClick={toggleTheme}
        className="absolute right-4 top-4 rounded-lg p-2 text-stadio-gray-dark dark:text-white/70 hover:bg-white/60 dark:hover:bg-white/10"
        aria-label="Cambiar tema"
      >
        {isDark ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="flex w-full items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="flex justify-center mb-8">
            <Logo withText={false} size={120} />
          </div>
          <h1 className="text-center text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            Bienvenido de nuevo
          </h1>
          <p className="mt-1 text-center text-sm text-stadio-gray dark:text-white/50">
            Inicia sesión para continuar en STADIO
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                Email
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className="w-full rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-white/5 py-2.5 pl-10 pr-3 text-sm text-stadio-black dark:text-white placeholder:text-stadio-gray focus:outline-none focus:ring-2 focus:ring-red-500/40"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                Contraseña
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-white/5 py-2.5 pl-10 pr-10 text-sm text-stadio-black dark:text-white placeholder:text-stadio-gray focus:outline-none focus:ring-2 focus:ring-red-500/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stadio-gray hover:text-stadio-gray-dark"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-stadio-gray-dark dark:text-white/60">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
                />
                Recordarme
              </label>
              <button type="button" onClick={openRecover} className="font-semibold text-stadio-red hover:underline">
                ¿Has olvidado tu contraseña?
              </button>
            </div>

            <Button type="submit" size="lg" className="w-full">
              INICIAR SESIÓN
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
            <span className="text-xs font-medium text-stadio-gray">O entra como demo</span>
            <div className="h-px flex-1 bg-gray-200 dark:bg-white/10" />
          </div>

          <div className="space-y-2.5">
            {demoButtons.map((b) => {
              const Icon = b.icon;
              return (
                <button
                  key={b.key}
                  onClick={() =>
                    enterAs(b.role, {
                      trainerEmployeeId: b.trainerEmployeeId,
                      trainerProfile: b.profile,
                      receptionEmployeeId: b.receptionEmployeeId,
                      maintenanceEmployeeId: b.maintenanceEmployeeId,
                    })
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-white/5 py-2.5 text-sm font-semibold text-stadio-black dark:text-white hover:border-stadio-red/40 hover:bg-stadio-gray-light dark:hover:bg-white/10 transition-colors"
                >
                  <Icon size={18} />
                  {b.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Modal
        open={rolePicker !== null}
        onClose={() => setRolePicker(null)}
        title="¿Con qué rol quieres entrar?"
      >
        {rolePicker && (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Has iniciado sesión como <strong className="text-stadio-black dark:text-white">{rolePicker.employeeName}</strong>.
              Tienes varios roles disponibles.
            </p>
            <div className="space-y-2">
              {rolePicker.hasReception && (
                <button
                  type="button"
                  onClick={chooseReception}
                  className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/50 dark:border-white/10"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                    <Briefcase size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-stadio-black dark:text-white">
                      Recepción
                    </span>
                    <span className="block text-xs text-stadio-gray dark:text-white/50">
                      Gestión diaria del club.
                    </span>
                  </span>
                  <ChevronRight size={16} className="text-stadio-gray" />
                </button>
              )}
              {rolePicker.hasMaintenance && (
                <button
                  type="button"
                  onClick={chooseMaintenance}
                  className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/50 dark:border-white/10"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                    <Wrench size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-stadio-black dark:text-white">
                      Mantenimiento
                    </span>
                    <span className="block text-xs text-stadio-gray dark:text-white/50">
                      Avisos de incidencias y cierre de reparaciones.
                    </span>
                  </span>
                  <ChevronRight size={16} className="text-stadio-gray" />
                </button>
              )}
              {rolePicker.roles.map((profile) => {
                const Icon = ROLE_ICONS[profile];
                return (
                  <button
                    key={profile}
                    type="button"
                    onClick={() => chooseRole(profile)}
                    className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/50 dark:border-white/10"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-stadio-black dark:text-white">
                        {TRAINER_PROFILE_LABELS[profile]}
                      </span>
                      <span className="block text-xs text-stadio-gray dark:text-white/50">
                        {TRAINER_PROFILE_DESCRIPTIONS[profile]}
                      </span>
                    </span>
                    <ChevronRight size={16} className="text-stadio-gray" />
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-stadio-gray dark:text-white/40">
              Podrás cambiar de rol más tarde desde la cabecera del portal.
            </p>
          </div>
        )}
      </Modal>

      <Modal open={twoFactorOpen} onClose={() => setTwoFactorOpen(false)} title="Verificación en dos pasos">
        <div className="space-y-3">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Introduce el código de tu app de autenticación para entrar como administrador.
          </p>
          <Field label="Código de verificación">
            <Input value={twoFactorCode} onChange={(e) => setTwoFactorCode(e.target.value)} placeholder="123456" />
          </Field>
          <Button className="w-full" onClick={confirmTwoFactor}>VERIFICAR Y ENTRAR</Button>
        </div>
      </Modal>

      <Modal open={recoverOpen} onClose={() => setRecoverOpen(false)} title="Recuperar contraseña">
        {recoverStep === 1 ? (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Introduce tu correo y te enviaremos un enlace para restablecer tu contraseña.
            </p>
            <Field label="Correo electrónico">
              <Input type="email" value={recoverEmail} onChange={(e) => setRecoverEmail(e.target.value)} placeholder="tu@email.com" />
            </Field>
            <Button className="w-full" onClick={sendRecoverLink}>ENVIAR ENLACE DE RECUPERACIÓN</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray dark:text-white/60">
              Enlace verificado. Establece tu nueva contraseña.
            </p>
            <Field label="Nueva contraseña">
              <Input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="••••••••" />
            </Field>
            <Field label="Confirmar contraseña">
              <Input type="password" value={confirmPass} onChange={(e) => setConfirmPass(e.target.value)} placeholder="••••••••" />
            </Field>
            <Button className="w-full" onClick={resetPassword}>CAMBIAR CONTRASEÑA</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
