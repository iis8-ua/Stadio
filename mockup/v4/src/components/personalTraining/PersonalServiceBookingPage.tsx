import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Info,
  User,
  Users,
} from "lucide-react";

import { ProfileAvatar } from "../ProfileAvatar";
import { BackButton } from "../BackButton";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { EmptyState } from "../EmptyState";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { useEmployees } from "../../features/employees/employeesStore";
import {
  PERSONAL_SERVICES,
  createPersonalTrainingSession,
  getAvailableTrainersForSlot,
  getDayHourOptions,
  getTrainerDaySlots,
  minutesToTime,
  timeToMinutes,
  usePersonalTrainingSessions,
  type PersonalServiceKind,
} from "../../features/personalTraining/personalTrainingBooking";
import { useToast } from "../../hooks/useToast";
import {
  addLocalDays,
  formatDateLong,
  formatDateShort,
  startOfLocalDay,
  toLocalDateKey,
} from "../../utils/date";
import type { PersonalTrainingSession } from "../../types";

function formatLongDate(dateKey: string): string {
  const text = formatDateLong(dateKey);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function dayLabel(dateKey: string): { weekday: string; day: string; month: string } {
  const date = new Date(`${dateKey}T12:00:00`);
  return {
    weekday: date
      .toLocaleDateString("es-ES", { weekday: "short" })
      .replace(".", "")
      .replace(/^./, (value) => value.toUpperCase()),
    day: String(date.getDate()),
    month: date
      .toLocaleDateString("es-ES", { month: "short" })
      .replace(".", ""),
  };
}

export function PersonalServiceBookingPage({ service }: { service: PersonalServiceKind }) {
  const config = PERSONAL_SERVICES[service];
  const Icon = service === "checkup" ? Activity : Dumbbell;
  const client = useCurrentClient();
  const employees = useEmployees();
  const { notify } = useToast();
  const navigate = useNavigate();

  const trainers = useMemo(
    () =>
      employees.filter(
        (employee) => employee.status === "Activo" && employee.roles.includes("personal")
      ),
    [employees]
  );

  const sessions = usePersonalTrainingSessions();
  const dayKeys = useMemo(() => {
    const today = startOfLocalDay(new Date());
    return Array.from({ length: 14 }, (_, index) =>
      toLocalDateKey(addLocalDays(today, index))
    );
  }, []);

  const [checked, setChecked] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => dayKeys[0]);
  const [mode, setMode] = useState<"trainer" | "hour">("trainer");
  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(null);
  const [selectedStart, setSelectedStart] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [lastCreated, setLastCreated] = useState<PersonalTrainingSession | null>(null);

  const now = new Date();
  const trainerSlots = trainers.map((trainer) => ({
    trainer,
    slots: getTrainerDaySlots(trainer, selectedDate, service, sessions, now),
  }));
  const hourOptions = getDayHourOptions(trainers, selectedDate, service, sessions, now);
  const selectedTrainer = trainers.find((trainer) => trainer.id === selectedTrainerId) ?? null;
  const selectedEnd = selectedStart
    ? minutesToTime(timeToMinutes(selectedStart) + config.durationMinutes)
    : null;
  const availableForSelectedHour =
    mode === "hour" && selectedStart
      ? getAvailableTrainersForSlot(
          trainers,
          selectedDate,
          selectedStart,
          service,
          sessions,
          now
        )
      : [];

  const resetSelection = () => {
    setSelectedTrainerId(null);
    setSelectedStart(null);
    setError("");
  };

  const changeDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    resetSelection();
  };

  const changeMode = (nextMode: "trainer" | "hour") => {
    if (nextMode === mode) return;
    setMode(nextMode);
    resetSelection();
  };

  const confirmBooking = () => {
    if (!selectedTrainer || !selectedStart) return;
    const result = createPersonalTrainingSession({
      clientId: client.id,
      trainerId: selectedTrainer.id,
      date: selectedDate,
      start: selectedStart,
      service,
    });
    if (!result.ok) {
      setError(result.message);
      notify(result.message, "warning");
      return;
    }
    setError("");
    setLastCreated(result.session);
    resetSelection();
    notify("Solicitud enviada. Pendiente de confirmación por el entrenador.", "success");
  };

  return (
    <div className="space-y-5">
      <BackButton />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            <Icon size={24} className="text-stadio-red" /> {config.label}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-stadio-gray dark:text-white/50">
            {config.shortDescription}
          </p>
        </div>
      </div>

      {lastCreated && (
        <Card className="border-stadio-amber/30 bg-stadio-amber-bg dark:bg-amber-950/20">
          <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Clock size={22} className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300" />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  {lastCreated.serviceType === "checkup"
                    ? "Solicitud de check-up enviada"
                    : "Solicitud de entrenamiento personal enviada"}
                </p>
                <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                  {lastCreated.trainerName} · {formatDateShort(lastCreated.date)} ·{" "}
                  {lastCreated.start}–{lastCreated.end} · {lastCreated.durationMinutes} min
                </p>
                <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Pendiente de confirmación por el entrenador. Te notificaremos cuando la
                  confirme o rechace. Puedes verlo en «Mis reservas».
                </p>
              </div>
            </div>
            <Badge variant="warning" dot>
              Pendiente de confirmación
            </Badge>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title="ENTRENADORES PERSONALES"
          subtitle={`${trainers.length} ${trainers.length === 1 ? "entrenador disponible" : "entrenadores disponibles"}`}
          action={<Users size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-4">
          {trainers.length === 0 ? (
            <EmptyState
              title="Sin entrenadores personales"
              message="No hay entrenadores personales activos en este momento."
            />
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {trainers.map((trainer) => (
                  <button
                    key={trainer.id}
                    type="button"
                    onClick={() => navigate(`/client/trainers/${trainer.id}`)}
                    aria-label={`Ver perfil de ${trainer.name}`}
                    className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/40 dark:border-white/10"
                  >
                    <ProfileAvatar
                      kind="employee"
                      id={trainer.id}
                      initials={trainer.initials}
                      size="md"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-bold text-stadio-black dark:text-white">
                      {trainer.name}
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-stadio-gray" />
                  </button>
                ))}
              </div>
              <Button
                onClick={() => {
                  setChecked(true);
                  resetSelection();
                }}
              >
                <CalendarDays size={16} />{" "}
                {checked ? "ACTUALIZAR DISPONIBILIDAD" : "COMPROBAR DISPONIBILIDAD"}
              </Button>
            </>
          )}
        </CardBody>
      </Card>

      {checked && trainers.length > 0 && (
        <>
          <Card>
            <CardHeader
              title="DISPONIBILIDAD"
              subtitle="Elige un día y después entrenador u hora"
              action={<Clock size={18} className="text-stadio-gray" />}
            />
            <CardBody className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                  Selecciona el día
                </p>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {dayKeys.map((dateKey) => {
                    const label = dayLabel(dateKey);
                    const selected = dateKey === selectedDate;
                    return (
                      <button
                        key={dateKey}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => changeDate(dateKey)}
                        className={`min-w-[72px] shrink-0 rounded-xl border px-3 py-2 text-center transition-colors ${
                          selected
                            ? "border-stadio-red bg-stadio-red text-white"
                            : "border-gray-200 bg-white text-stadio-black hover:border-stadio-red/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
                        }`}
                      >
                        <span
                          className={`block text-[10px] font-bold uppercase tracking-wide ${
                            selected ? "text-white/75" : "text-stadio-gray"
                          }`}
                        >
                          {label.weekday}
                        </span>
                        <span className="block text-lg font-extrabold leading-tight">
                          {label.day}
                        </span>
                        <span
                          className={`block text-[10px] font-semibold ${
                            selected ? "text-white/75" : "text-stadio-gray"
                          }`}
                        >
                          {label.month}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
                  <button
                    type="button"
                    aria-pressed={mode === "trainer"}
                    onClick={() => changeMode("trainer")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      mode === "trainer"
                        ? "bg-stadio-red text-white"
                        : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                    }`}
                  >
                    Entrenador
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "hour"}
                    onClick={() => changeMode("hour")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      mode === "hour"
                        ? "bg-stadio-red text-white"
                        : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                    }`}
                  >
                    Hora
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-stadio-gray dark:text-white/50">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border border-gray-300 bg-white dark:border-white/30 dark:bg-white/10" />
                    Disponible
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-stadio-red" />
                    Seleccionado
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-stadio-gray-light dark:bg-white/15" />
                    No disponible
                  </span>
                </div>
              </div>

              {mode === "trainer" ? (
                <div className="space-y-3">
                  {trainerSlots.map(({ trainer, slots }) => {
                    const availableCount = slots.filter((slot) => slot.available).length;
                    return (
                      <div
                        key={trainer.id}
                        className={`rounded-xl border p-3 transition-colors ${
                          selectedTrainerId === trainer.id
                            ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                            : "border-gray-100 dark:border-white/10"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <ProfileAvatar
                              kind="employee"
                              id={trainer.id}
                              initials={trainer.initials}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => navigate(`/client/trainers/${trainer.id}`)}
                                className="truncate text-left text-sm font-bold text-stadio-black hover:text-stadio-red hover:underline dark:text-white"
                              >
                                {trainer.name}
                              </button>
                            </div>
                          </div>
                          <Badge variant={availableCount > 0 ? "success" : "neutral"}>
                            {availableCount > 0
                              ? `${availableCount} ${availableCount === 1 ? "hueco" : "huecos"}`
                              : "Sin huecos"}
                          </Badge>
                        </div>

                        {slots.length === 0 ? (
                          <p className="mt-3 rounded-lg bg-stadio-gray-light px-3 py-2 text-xs text-stadio-gray dark:bg-white/5 dark:text-white/50">
                            No tiene horario laboral disponible para este día.
                          </p>
                        ) : (
                          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                            {slots.map((slot) => {
                              const selected =
                                selectedTrainerId === trainer.id &&
                                selectedStart === slot.start;
                              return (
                                <button
                                  key={slot.start}
                                  type="button"
                                  disabled={!slot.available}
                                  aria-pressed={selected}
                                  aria-label={`${trainer.name}, ${slot.start} a ${slot.end}: ${
                                    slot.available ? "disponible" : "no disponible"
                                  }`}
                                  onClick={() => {
                                    if (!slot.available) return;
                                    setSelectedTrainerId(trainer.id);
                                    setSelectedStart(slot.start);
                                    setError("");
                                  }}
                                  className={`min-w-[96px] shrink-0 rounded-xl border px-3 py-2 text-left transition-colors ${
                                    selected
                                      ? "border-stadio-red bg-stadio-red text-white"
                                      : slot.available
                                        ? "border-gray-200 bg-white text-stadio-black hover:border-stadio-red/50 dark:border-white/15 dark:bg-white/5 dark:text-white"
                                        : "cursor-not-allowed border-gray-100 bg-stadio-gray-light text-stadio-gray dark:border-white/5 dark:bg-white/5 dark:text-white/30"
                                  }`}
                                >
                                  <span className="block text-sm font-extrabold">
                                    {slot.start}
                                  </span>
                                  <span
                                    className={`mt-0.5 block text-[11px] font-semibold ${
                                      selected
                                        ? "text-white/80"
                                        : slot.available
                                          ? "text-stadio-gray"
                                          : "text-stadio-gray/60"
                                    }`}
                                  >
                                    {slot.end}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {hourOptions.length === 0 ? (
                    <EmptyState
                      title="Sin horas disponibles"
                      message="No hay entrenadores con horario laboral para este día."
                    />
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {hourOptions.map((option) => {
                          const freeCount = option.availableTrainerIds.length;
                          const selected = selectedStart === option.start;
                          return (
                            <button
                              key={option.start}
                              type="button"
                              disabled={freeCount === 0}
                              aria-pressed={selected}
                              onClick={() => {
                                setSelectedStart(option.start);
                                setSelectedTrainerId(null);
                                setError("");
                              }}
                              className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                                selected
                                  ? "border-stadio-red bg-stadio-red text-white"
                                  : freeCount > 0
                                    ? "border-gray-200 bg-white text-stadio-black hover:border-stadio-red/50 dark:border-white/15 dark:bg-white/5 dark:text-white"
                                    : "cursor-not-allowed border-gray-100 bg-stadio-gray-light text-stadio-gray dark:border-white/5 dark:bg-white/5 dark:text-white/30"
                              }`}
                            >
                              <span className="block text-sm font-extrabold">
                                {option.start}–{option.end}
                              </span>
                              {freeCount > 0 && (
                                <span
                                  className={`mt-0.5 block text-[11px] font-semibold ${
                                    selected ? "text-white/80" : "text-stadio-green"
                                  }`}
                                >
                                  {freeCount} {freeCount === 1 ? "entrenador" : "entrenadores"}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {selectedStart && (
                        <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                          <p className="text-xs font-bold text-stadio-black dark:text-white">
                            Entrenadores disponibles de {selectedStart} a {selectedEnd}
                          </p>
                          {availableForSelectedHour.length === 0 ? (
                            <p className="mt-2 text-xs text-stadio-gray dark:text-white/50">
                              No hay ningún entrenador disponible en esa hora. Prueba con otra.
                            </p>
                          ) : (
                            <>
                              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {availableForSelectedHour.map((trainer) => {
                                  const selected = selectedTrainerId === trainer.id;
                                  return (
                                    <div
                                      key={trainer.id}
                                      className={`flex items-center gap-2 rounded-xl border p-2 transition-colors ${
                                        selected
                                          ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                                          : "border-gray-200 bg-white hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        aria-pressed={selected}
                                        onClick={() => {
                                          setSelectedTrainerId(trainer.id);
                                          setError("");
                                        }}
                                        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left"
                                      >
                                        <ProfileAvatar
                                          kind="employee"
                                          id={trainer.id}
                                          initials={trainer.initials}
                                          size="sm"
                                        />
                                        <span className="min-w-0 flex-1 truncate text-sm font-bold text-stadio-black dark:text-white">
                                          {trainer.name}
                                        </span>
                                        {selected && (
                                          <CheckCircle2 size={18} className="shrink-0 text-stadio-red" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => navigate(`/client/trainers/${trainer.id}`)}
                                        aria-label={`Ver perfil de ${trainer.name}`}
                                        title="Ver perfil"
                                        className="shrink-0 rounded-lg p-2 text-stadio-gray transition-colors hover:bg-stadio-gray-light hover:text-stadio-red dark:hover:bg-white/10"
                                      >
                                        <User size={16} />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </CardBody>
          </Card>

          {selectedStart && (
            <Card>
              <CardHeader
                title="TU SOLICITUD"
                subtitle={config.label}
                action={<CalendarDays size={18} className="text-stadio-gray" />}
              />
              <CardBody className="space-y-4">
                <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-stadio-gray">
                    {config.label}
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">
                    {formatLongDate(selectedDate)}
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
                    {selectedStart}–{selectedEnd} · {config.durationMinutes} minutos
                  </p>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-stadio-gray">Entrenador</span>
                    <span className="text-right font-bold text-stadio-black dark:text-white">
                      {selectedTrainer?.name ?? "Selecciona un entrenador disponible"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-stadio-gray">Duración</span>
                    <span className="font-bold text-stadio-black dark:text-white">
                      {config.durationMinutes} minutos
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-stadio-gray">Importe</span>
                    <span className="font-bold text-stadio-black dark:text-white">
                      {config.price}€
                    </span>
                  </div>
                </div>
                {error && (
                  <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
                    {error}
                  </div>
                )}
                <Button
                  className="w-full"
                  disabled={!selectedTrainer || !selectedStart}
                  onClick={confirmBooking}
                >
                  SOLICITAR {config.label.toUpperCase()}
                </Button>
                {!selectedTrainer && (
                  <p className="flex items-start gap-1.5 text-[11px] text-stadio-gray dark:text-white/40">
                    <Info size={12} className="mt-0.5 shrink-0" />
                    Selecciona un entrenador para poder enviar la solicitud.
                  </p>
                )}
              </CardBody>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
