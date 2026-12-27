import { useMemo, useState } from "react";
import { Award, Bell, Globe2, Mail, Palette, Pencil, Phone, Plus, Sparkles, User, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { Modal } from "../../components/Modal";
import { Field, Input, Select } from "../../components/Input";
import { ProfileView } from "../../components/ProfileView";
import { ToggleSwitch } from "../../components/ToggleSwitch";
import { clients } from "../../data/users";
import { equipment, findEmployeeById, incidents } from "../../data/employees";
import { getScheduleForClient } from "../../features/routines/routineAssignments";
import { getAssignedTrainerId } from "../../features/trainer/personalTrainer";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { SPORTS_CLASS_TEMPLATES } from "../../features/sports/sportsConfig";
import { useAuth, trainerProfileLabel } from "../../features/auth/authContext";
import {
  updateTrainerProfile,
  useTrainerProfile,
  type UserProfileData,
} from "../../features/profile/userProfile";
import { getTrainerClassStats } from "../../features/trainer/trainerStats";
import {
  updateNotificationPreferences,
  useNotificationPreferences,
  type NotificationPreferences,
} from "../../features/settings/notificationPreferences";
import {
  updatePreferences,
  usePreferences,
  type Language,
} from "../../features/settings/preferences";
import { useToast } from "../../hooks/useToast";
import { useTheme } from "../../hooks/useTheme";

const NOTIFICATION_OPTIONS: {
  key: keyof NotificationPreferences;
  label: string;
  description: string;
}[] = [
  { key: "assignments", label: "Nuevas asignaciones", description: "Cuando te asignen una clase o sesión." },
  { key: "scheduleChanges", label: "Cambios o cancelaciones", description: "Si se modifica o cancela una sesión tuya." },
  { key: "adminMessages", label: "Comunicaciones del administrador", description: "Avisos y mensajes del centro." },
];

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function countSportsTaughtThisMonth(
  templates: { day: number; start: string }[],
  now: Date
): number {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  let count = 0;

  for (const template of templates) {
    for (let day = 1; day <= now.getDate(); day++) {
      const date = new Date(now.getFullYear(), now.getMonth(), day);
      const weekday = (date.getDay() + 6) % 7;
      if (weekday !== template.day) continue;

      if (day === now.getDate()) {
        const [hours, minutes] = template.start.split(":").map(Number);
        if (hours * 60 + minutes > nowMinutes) continue;
      }
      count += 1;
    }
  }

  return count;
}

export function TrainerProfile() {
  const { notify } = useToast();
  const { isDark, toggleTheme } = useTheme();
  const preferences = usePreferences();
  const { trainerProfile, trainerEmployeeId } = useAuth();
  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainer = findEmployeeById(currentTrainerId);
  const profile = useTrainerProfile(currentTrainerId);
  const notificationPrefs = useNotificationPreferences();

  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<UserProfileData>(profile);
  const [formErrors, setFormErrors] = useState<{ name?: string; email?: string; phone?: string }>({});

  const myClients = clients.filter((c) => getAssignedTrainerId(c.id) === currentTrainerId);
  const assignedRoutineCount = new Set(
    myClients.flatMap((client) => getScheduleForClient(client.id).map((a) => a.routineId))
  ).size;
  const now = new Date();
  const mySportsTemplates = SPORTS_CLASS_TEMPLATES.filter(
    (template) => template.monitorId === currentTrainerId
  );
  const sportsTaughtCount = countSportsTaughtThisMonth(mySportsTemplates, now);
  const sportsMonthLabel = capitalize(
    now.toLocaleDateString("es-ES", { month: "long", year: "numeric" })
  );
  const classStats = useMemo(() => getTrainerClassStats(trainer), [trainer]);

  const stats: { value: string; label: string; hint?: string }[] =
    trainerProfile === "class_instructor"
      ? [
          {
            value: String(classStats.monthTaughtCount),
            label: "Clases impartidas",
            hint: classStats.monthHint,
          },
          {
            value: String(classStats.upcomingSessionCount),
            label: "Próximas clases asignadas",
            hint: "Sesiones pendientes de impartir",
          },
        ]
      : trainerProfile === "fitness_instructor"
        ? [
            {
              value: String(equipment.filter((item) => item.status === "Disponible").length),
              label: "Equipos disponibles",
              hint: "Estado actual",
            },
            {
              value: String(incidents.filter((incident) => incident.status !== "Resuelta").length),
              label: "Incidencias abiertas",
              hint: "Pendientes de resolver",
            },
          ]
        : trainerProfile === "sports_monitor"
          ? [
              {
                value: String(sportsTaughtCount),
                label: "Clases deportivas impartidas",
                hint:
                  sportsTaughtCount === 0
                    ? "Sin sesiones impartidas este mes"
                    : `Este mes · ${sportsMonthLabel}`,
              },
              {
                value: String(trainer?.sports?.length ?? 0),
                label: "Deportes que imparte",
                hint:
                  (trainer?.sports ?? [])
                    .map((sport) => (sport === "padel" ? "Pádel" : "Tenis"))
                    .join(" · ") || "Sin deportes asignados",
              },
            ]
          : [
              { value: String(myClients.length), label: "Clientes activos", hint: "Asignados actualmente" },
              { value: String(assignedRoutineCount), label: "Rutinas asignadas", hint: "A tus clientes activos" },
            ];

  const closeEdit = () => {
    setEditOpen(false);
    setFormErrors({});
  };

  const openEdit = () => {
    setDraft(profile);
    setFormErrors({});
    setEditOpen(true);
  };

  const updateDraft = (patch: Partial<UserProfileData>) => {
    setDraft((current) => ({ ...current, ...patch }));
    if (Object.keys(formErrors).length > 0) setFormErrors({});
  };

  const validateProfile = (): boolean => {
    const errors: typeof formErrors = {};
    if (!draft.name.trim()) errors.name = "El nombre es obligatorio.";
    if (!draft.email.trim()) errors.email = "El correo es obligatorio.";
    else if (!isValidEmail(draft.email.trim())) errors.email = "Introduce un correo válido.";
    if (!draft.phone.trim()) errors.phone = "El teléfono es obligatorio.";
    else if (!isValidPhone(draft.phone.trim())) errors.phone = "Introduce un teléfono válido (9-15 dígitos).";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const saveProfile = () => {
    if (!validateProfile()) {
      notify("Revisa los datos marcados en rojo", "error");
      return;
    }
    updateTrainerProfile(currentTrainerId, {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      skills: draft.skills ?? [],
      certifications: draft.certifications ?? [],
    });
    closeEdit();
    notify("Perfil actualizado");
  };

  const toggleNotification = (key: keyof NotificationPreferences) => {
    updateNotificationPreferences({ [key]: !notificationPrefs[key] });
  };

  return (
    <>
      <ProfileView
        initials={trainer?.initials ?? "EN"}
        avatar={profile.avatar}
        onAvatarSelect={(dataUrl) => {
          updateTrainerProfile(currentTrainerId, { avatar: dataUrl });
          notify("Foto de perfil actualizada");
        }}
        onAvatarRemove={() => {
          updateTrainerProfile(currentTrainerId, { avatar: undefined });
          notify("Foto de perfil eliminada", "info");
        }}
        onAvatarError={(message) => notify(message, "error")}
        name={profile.name || trainer?.name || "Entrenador"}
        badges={
          trainer ? (
            <Badge variant="info" dot>
              {trainerProfileLabel(trainerProfile)}
            </Badge>
          ) : undefined
        }
        stats={stats}
        statsTitle="RESUMEN DE ACTIVIDAD"
        action={
          <Button variant="secondary" size="sm" onClick={openEdit}>
            <Pencil size={16} /> EDITAR PERFIL
          </Button>
        }
      >
        <Card>
          <CardHeader title="DATOS PERSONALES Y DE CONTACTO" />
          <CardBody className="space-y-3">
            <ContactRow
              icon={User}
              label="Nombre y apellidos"
              value={profile.name}
              empty="Sin nombre registrado"
            />
            <ContactRow
              icon={Mail}
              label="Correo electrónico"
              value={profile.email}
              empty="Sin correo registrado"
            />
            <ContactRow
              icon={Phone}
              label="Teléfono"
              value={profile.phone}
              empty="Sin teléfono registrado"
            />
          </CardBody>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2">
          <Card>
            <CardHeader
              title="HABILIDADES"
              subtitle="Competencias profesionales"
              action={<Sparkles size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              {(profile.skills ?? []).length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {(profile.skills ?? []).map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin habilidades registradas. Puedes añadirlas desde «Editar perfil».
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="CERTIFICACIONES"
              subtitle="Titulaciones y acreditaciones"
              action={<Award size={18} className="text-stadio-gray" />}
            />
            <CardBody>
              {(profile.certifications ?? []).length > 0 ? (
                <ul className="space-y-1.5">
                  {(profile.certifications ?? []).map((certification) => (
                    <li
                      key={certification}
                      className="flex items-start gap-2 text-sm text-stadio-gray-dark dark:text-white/70"
                    >
                      <Award size={14} className="mt-0.5 shrink-0 text-stadio-red" />
                      {certification}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-stadio-gray dark:text-white/50">
                  Sin certificaciones registradas. Puedes añadirlas desde «Editar perfil».
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title="PREFERENCIAS" action={<Palette size={18} className="text-stadio-gray" />} />
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-gray-100 p-4 dark:border-white/10">
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">Modo oscuro</p>
                <p className="text-xs text-stadio-gray">Cambia la apariencia de la aplicación</p>
              </div>
              <ToggleSwitch checked={isDark} onChange={toggleTheme} label="Modo oscuro" />
            </div>

            <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
              <Field label="Idioma">
                <div className="flex items-center gap-2">
                  <Globe2 size={16} className="text-stadio-gray" />
                  <Select
                    value={preferences.language}
                    onChange={(event) => {
                      updatePreferences({ language: event.target.value as Language });
                      notify("Preferencia de idioma guardada", "success");
                    }}
                  >
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </Select>
                </div>
              </Field>
            </div>

            <div className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
              <div className="flex items-start gap-3">
                <Bell size={18} className="mt-0.5 text-stadio-red" />
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">Avisos en la aplicación</p>
                  <p className="text-xs text-stadio-gray">Elige qué comunicaciones quieres recibir</p>
                </div>
              </div>
              <div className="mt-3 space-y-1 border-t border-gray-100 pt-3 dark:border-white/10">
                {NOTIFICATION_OPTIONS.map((option) => (
                  <div key={option.key} className="flex items-center justify-between gap-3 py-2">
                    <div>
                      <p className="text-sm font-semibold text-stadio-black dark:text-white">{option.label}</p>
                      <p className="text-xs text-stadio-gray">{option.description}</p>
                    </div>
                    <ToggleSwitch
                      checked={notificationPrefs[option.key]}
                      onChange={() => toggleNotification(option.key)}
                      label={option.label}
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>
      </ProfileView>

      <Modal open={editOpen} onClose={closeEdit} title="Editar perfil">
        <div className="space-y-4">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
              Datos personales y de contacto
            </p>
            <Field label="Nombre y apellidos">
              <Input value={draft.name} onChange={(e) => updateDraft({ name: e.target.value })} />
              {formErrors.name && (
                <span className="mt-1 block text-xs font-semibold text-stadio-red">{formErrors.name}</span>
              )}
            </Field>
            <Field label="Correo electrónico">
              <Input type="email" value={draft.email} onChange={(e) => updateDraft({ email: e.target.value })} />
              {formErrors.email && (
                <span className="mt-1 block text-xs font-semibold text-stadio-red">{formErrors.email}</span>
              )}
            </Field>
            <Field label="Teléfono">
              <Input value={draft.phone} onChange={(e) => updateDraft({ phone: e.target.value })} />
              {formErrors.phone && (
                <span className="mt-1 block text-xs font-semibold text-stadio-red">{formErrors.phone}</span>
              )}
            </Field>
          </div>

          <div className="space-y-3 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
              Perfil profesional
            </p>
            <ProfileListEditor
              label="Habilidades"
              placeholder="Ej. Entrenamiento de fuerza"
              items={draft.skills ?? []}
              onChange={(skills) => updateDraft({ skills })}
              emptyText="Aún no has añadido habilidades."
            />
            <ProfileListEditor
              label="Certificaciones"
              placeholder="Ej. Certificación NSCA-CPT"
              items={draft.certifications ?? []}
              onChange={(certifications) => updateDraft({ certifications })}
              emptyText="Aún no has añadido certificaciones."
            />
          </div>

          <Button className="w-full" onClick={saveProfile}>GUARDAR CAMBIOS</Button>
        </div>
      </Modal>
    </>
  );
}

function ProfileListEditor({
  label,
  placeholder,
  items,
  onChange,
  emptyText,
}: {
  label: string;
  placeholder: string;
  items: string[];
  onChange: (items: string[]) => void;
  emptyText: string;
}) {
  const [value, setValue] = useState("");

  const addItem = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!items.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...items, trimmed]);
    }
    setValue("");
  };

  return (
    <div>
      <Field label={label}>
        <div className="flex gap-2">
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addItem();
              }
            }}
            placeholder={placeholder}
          />
          <button
            type="button"
            onClick={addItem}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-gray-200 px-3 text-xs font-bold text-stadio-gray-dark transition-colors hover:border-stadio-red/50 hover:text-stadio-red dark:border-white/15 dark:text-white/70"
          >
            <Plus size={14} /> Añadir
          </button>
        </div>
      </Field>
      {items.length === 0 ? (
        <p className="mt-2 text-xs text-stadio-gray dark:text-white/40">{emptyText}</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {items.map((item) => (
            <span
              key={item}
              className="inline-flex items-center gap-1.5 rounded-full bg-stadio-gray-light px-2.5 py-1 text-xs font-semibold text-stadio-gray-dark dark:bg-white/10 dark:text-white/70"
            >
              {item}
              <button
                type="button"
                onClick={() => onChange(items.filter((current) => current !== item))}
                aria-label={`Quitar ${item}`}
                className="rounded-full p-0.5 text-stadio-gray hover:bg-black/10 hover:text-stadio-red dark:text-white/50 dark:hover:bg-white/10"
              >
                <X size={12} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  empty,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  empty: string;
}) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon size={16} className="mt-0.5 shrink-0 text-stadio-red" />
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">{label}</p>
        {value ? (
          <p className="break-words text-stadio-gray-dark dark:text-white/70">{value}</p>
        ) : (
          <p className="italic text-stadio-gray dark:text-white/40">{empty}</p>
        )}
      </div>
    </div>
  );
}
