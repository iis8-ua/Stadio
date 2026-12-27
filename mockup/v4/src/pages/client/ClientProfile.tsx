import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarClock,
  CalendarDays,
  Dumbbell,
  Lock,
  Pencil,
  Ruler,
  Settings,
  Ticket,
  Trophy,
} from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { AvatarUpload } from "../../components/AvatarUpload";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { Field, Input, Select } from "../../components/Input";
import { ClientWorkoutHistory } from "../../components/ClientWorkoutHistory";
import { AchievementCard } from "../../components/AchievementCard";
import { LevelProgress } from "../../components/LevelProgress";
import { WorkoutTrendCard } from "../../components/WorkoutTrendCard";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useClientMembership } from "../../features/membership/membershipStore";
import { updateClient } from "../../features/clients/clientsStore";
import {
  changeAccountPassword,
  findAccountByEmail,
  syncAccountContact,
} from "../../features/accounts/accountsStore";
import { FEATURED_ACHIEVEMENTS } from "../../features/community/communityData";
import {
  CURRENT_USER_ID,
  achievementUnlockedBy,
  useCommunityAchievements,
} from "../../features/community/communityStore";
import { useUserPoints } from "../../features/community/userPoints";
import {
  updateClientProfile,
  useClientProfile,
  verifyClientEmail,
} from "../../features/profile/clientProfile";
import { useClientTrainingHistory } from "../../features/training/trainingLogs";
import { convertWeight, toBaseWeight, usePreferences } from "../../features/settings/preferences";
import { useToast } from "../../hooks/useToast";

const MODULES: { label: string; icon: typeof CalendarDays; to: string }[] = [
  { label: "Calendario", icon: CalendarDays, to: "/client/profile/calendar" },
  { label: "Ejercicios", icon: Dumbbell, to: "/client/profile/exercises" },
  { label: "Estadísticas", icon: BarChart3, to: "/client/profile/stats" },
  { label: "Medidas", icon: Ruler, to: "/client/profile/measures" },
  { label: "Mis clases", icon: Ticket, to: "/client/profile/bookings" },
  { label: "Mis reservas", icon: CalendarClock, to: "/client/profile/reservations" },
  { label: "Nivel deportivo", icon: Trophy, to: "/client/sports/level" },
  { label: "Configuración", icon: Settings, to: "/client/profile/settings" },
];

const GOALS = ["Hipertrofia", "Fuerza", "Resistencia", "Pérdida de grasa", "CrossFit", "Salud general", "Tonificación"];

const FREQUENCIES = [
  "1 día/semana",
  "2 días/semana",
  "3 días/semana",
  "4 días/semana",
  "5 días/semana",
  "6 días/semana",
  "7 días/semana",
];

function toISO(dmy: string): string {
  const [d, m, y] = dmy.split("/");
  if (!d || !m || !y) return "";
  return `${y}-${m}-${d}`;
}

function toDMY(iso: string): string {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return "";
  return `${d}/${m}/${y}`;
}

export function ClientProfile() {
  const { notify } = useToast();
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);
  const profile = useClientProfile(client.id);
  const prefs = usePreferences();
  const navigate = useNavigate();
  const hasSportLevel =
    membership.addons.includes("padel") || membership.addons.includes("tennis");
  const visibleModules = MODULES.filter(
    (module) => module.to !== "/client/sports/level" || hasSportLevel
  );

  // Editar perfil
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editEmail, setEditEmail] = useState(profile.email);
  const [editSex, setEditSex] = useState<"Hombre" | "Mujer">(profile.sex);
  const [editBirth, setEditBirth] = useState(profile.birthDate);
  const [editGoal, setEditGoal] = useState(profile.goal);
  const [editTargetWeight, setEditTargetWeight] = useState(String(profile.targetWeight));
  const [editFrequency, setEditFrequency] = useState(profile.frequency);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showAllAchievements, setShowAllAchievements] = useState(false);

  const allWorkouts = useClientTrainingHistory(client.id);
  const totalWorkouts = allWorkouts.length;
  const communityAchievements = useCommunityAchievements()
    .filter((achievement) => achievement.active)
    .map((achievement) => ({
      ...achievement,
      unlocked: achievementUnlockedBy(achievement.id).includes(CURRENT_USER_ID),
    }));
  const achievements = showAllAchievements
    ? communityAchievements
    : communityAchievements.slice(0, FEATURED_ACHIEVEMENTS);
  const points = useUserPoints();

  const openEdit = () => {
    setEditName(profile.name);
    setEditEmail(profile.email);
    setEditSex(profile.sex);
    setEditBirth(profile.birthDate);
    setEditGoal(profile.goal);
    setEditTargetWeight(String(Math.round(convertWeight(profile.targetWeight, prefs) * 10) / 10));
    setEditFrequency(profile.frequency);
    setEditOpen(true);
  };

  const saveProfile = () => {
    const emailChanged = editEmail.trim().toLowerCase() !== profile.email.trim().toLowerCase();
    const targetValue = Number(editTargetWeight);
    const targetWeight =
      Number.isFinite(targetValue) && targetValue > 0
        ? Math.round(toBaseWeight(targetValue, prefs) * 10) / 10
        : profile.targetWeight;
    const nextName = editName.trim() || profile.name;
    const nextEmail = editEmail.trim();
    updateClientProfile(
      {
        name: nextName,
        email: nextEmail,
        sex: editSex,
        birthDate: editBirth,
        goal: editGoal,
        targetWeight,
        frequency: editFrequency,
        ...(emailChanged ? { emailVerified: false } : {}),
      },
      client.id
    );
    updateClient(client.id, { name: nextName, email: nextEmail });
    syncAccountContact("client", client.id, { email: nextEmail, name: nextName });
    setEditOpen(false);
    notify(emailChanged ? "Perfil actualizado. Verifica tu nuevo correo." : "Perfil actualizado");
  };

  const verifyEmail = () => {
    verifyClientEmail(client.id);
    notify("Correo verificado correctamente");
  };

  const changePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      notify("Rellena todos los campos", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      notify("Las contraseñas no coinciden", "error");
      return;
    }
    if (newPassword.length < 6) {
      notify("La contraseña debe tener al menos 6 caracteres", "error");
      return;
    }
    if (findAccountByEmail(profile.email)) {
      const result = await changeAccountPassword(profile.email, currentPassword, newPassword);
      if (!result.ok) {
        notify(result.message, "error");
        return;
      }
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    notify("Contraseña cambiada correctamente");
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="flex flex-col items-center gap-5 py-6 sm:flex-row sm:gap-6">
          <AvatarUpload
            initials={client.initials}
            src={profile.avatar}
            size="lg"
            onSelect={(dataUrl) => {
              updateClientProfile({ avatar: dataUrl }, client.id);
              updateClient(client.id, { avatar: dataUrl });
              notify("Foto de perfil actualizada");
            }}
            onRemove={() => {
              updateClientProfile({ avatar: undefined }, client.id);
              updateClient(client.id, { avatar: undefined });
              notify("Foto de perfil eliminada", "info");
            }}
            onError={(message) => notify(message, "error")}
          />

          <div className="text-center sm:flex-1 sm:text-left">
            <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
              {profile.name}
            </h1>

            <div className="mt-4 inline-flex items-center gap-3 rounded-2xl bg-stadio-red/10 px-4 py-2.5">
              <Dumbbell size={22} className="text-stadio-red" />
              <span className="text-2xl font-extrabold leading-none text-stadio-black dark:text-white">
                {totalWorkouts.toLocaleString("es-ES")}
              </span>
              <span className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                entrenamientos
                <br />
                completados
              </span>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={openEdit} className="self-center">
            <Pencil size={15} /> Editar
          </Button>
        </CardBody>
      </Card>

      <LevelProgress points={points} />

      <Card>
        <CardHeader
          title="LOGROS Y MEDALLAS"
          action={
            <Button variant="ghost" size="sm" onClick={() => setShowAllAchievements((v) => !v)}>
              {showAllAchievements ? "Ver destacados" : "Ver todos"}
            </Button>
          }
        />
        <CardBody className="space-y-3">
          {achievements.map((a) => (
            <AchievementCard key={a.id} achievement={a} />
          ))}
        </CardBody>
      </Card>

      <WorkoutTrendCard workouts={allWorkouts} />

      <Card>
        <CardBody>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {visibleModules.map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => navigate(m.to)}
                  className="flex flex-col items-center gap-3 rounded-2xl border border-gray-100 p-4 transition-colors hover:border-stadio-red/40 dark:border-white/10"
                >
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
                    <Icon size={22} />
                  </span>
                  <span className="text-sm font-bold text-stadio-black dark:text-white">{m.label}</span>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <ClientWorkoutHistory workouts={allWorkouts} />

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editar perfil">
        <div className="space-y-3">
          <Field label="Nombre de usuario">
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
          </Field>

          <Field label="Email">
            <div className="flex gap-2">
              <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
              {!profile.emailVerified && (
                <Button type="button" variant="secondary" onClick={verifyEmail} className="shrink-0">
                  Verificar
                </Button>
              )}
            </div>
          </Field>
          {!profile.emailVerified && (
            <p className="text-xs text-stadio-amber">Tu correo no está verificado. Verifícalo para reservar y pagar.</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Sexo">
              <Select value={editSex} onChange={(e) => setEditSex(e.target.value as "Hombre" | "Mujer")}>
                <option>Hombre</option>
                <option>Mujer</option>
              </Select>
            </Field>
            <Field label="Fecha de nacimiento">
              <Input
                type="date"
                value={toISO(editBirth)}
                onChange={(e) => setEditBirth(toDMY(e.target.value))}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Objetivo">
              <Select value={editGoal} onChange={(e) => setEditGoal(e.target.value)}>
                {Array.from(new Set([...GOALS, profile.goal])).map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </Select>
            </Field>
            <Field label={`Peso objetivo (${prefs.weightUnit})`}>
              <Input
                type="number"
                step="any"
                min={0}
                inputMode="decimal"
                value={editTargetWeight}
                onChange={(e) => setEditTargetWeight(e.target.value)}
              />
            </Field>
            <Field label="Entrena por semana">
              <Select value={editFrequency} onChange={(e) => setEditFrequency(e.target.value)}>
                {Array.from(new Set([...FREQUENCIES, profile.frequency])).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="space-y-3 border-t border-gray-100 pt-3 dark:border-white/10">
            <div className="flex items-center gap-2">
              <Lock size={18} className="text-stadio-red" />
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">Cambiar contraseña</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Contraseña actual">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </Field>
              <Field label="Nueva contraseña">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </Field>
              <Field label="Confirmar contraseña">
                <Input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-xs text-stadio-gray transition-colors hover:text-stadio-black dark:hover:text-white"
              >
                {showPassword ? "Ocultar contraseñas" : "Mostrar contraseñas"}
              </button>
              <Button variant="secondary" onClick={() => void changePassword()}>
                Cambiar contraseña
              </Button>
            </div>
          </div>

          <Button className="w-full" onClick={saveProfile}>
            GUARDAR CAMBIOS
          </Button>
        </div>
      </Modal>
    </div>
  );
}
