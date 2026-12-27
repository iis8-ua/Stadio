import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRightLeft,
  CalendarDays,
  Check,
  CheckCheck,
  Clock,
  MapPin,
  Timer,
  User,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { SportsRelocationModal } from "./SportsRelocationModal";
import { CancelSportSessionModal } from "./CancelSportSessionModal";
import { ProfileAvatar } from "../ProfileAvatar";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Modal } from "../Modal";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import {
  formatSportRating,
  sportRatingLabel,
  useSportsLevels,
} from "../../features/sports/sportsLevels";
import {
  adjustPlayerSportLevel,
  useSportsProfile,
} from "../../features/sports/sportsProfile";
import {
  adjustClientBehaviorScore,
  behaviorLabelForScore,
  formatBehaviorScore,
  useClientBehavior,
} from "../../features/sports/clientBehavior";
import {
  getSessionOccupancy,
  type SessionTimeStatus,
} from "../../features/sports/sportsMonitorData";
import {
  getAttendanceStatus,
  getAttendanceSummary,
  isAttendanceOpen,
  markAllSportsAttendanceAttended,
  setSportsAttendance,
  useSportsAttendanceRecords,
  type SportsAttendanceStatus,
} from "../../features/sports/sportsAttendance";
import {
  applyFacilityAssignments,
  facilityKindLabel,
  getCurrentFacility,
  getFacilityOptions,
  setSportsFacilityAssignment,
  useSportsFacilityAssignments,
} from "../../features/sports/sportsFacilityAssignments";
import { useFacilityReservations } from "../../features/facilities/reservations";
import { getFacilityDefinition } from "../../features/facilities/facilityConfig";
import {
  getPublishedSportSessions,
  useAdminSportsState,
} from "../../features/sports/adminSportsStore";
import { clients } from "../../data/users";
import { findEmployeeById } from "../../data/employees";
import { useToast } from "../../hooks/useToast";
import { addLocalDays, combineLocalDateTime, formatDateLong, formatDateShort, parseLocalDateKey, toLocalDateKey } from "../../utils/date";
import type { SportSession, SportsReservation } from "../../types";

const TIME_STATUS: Record<
  SessionTimeStatus,
  { label: string; variant: "info" | "warning" | "neutral" }
> = {
  upcoming: { label: "Próxima", variant: "info" },
  in_progress: { label: "En curso", variant: "warning" },
  finished: { label: "Finalizada", variant: "neutral" },
};

interface SportsClassDetailModalProps {
  session: SportSession | null;
  reservations: SportsReservation[];
  onClose: () => void;
}

export function SportsClassDetailModal({
  session,
  reservations,
  onClose,
}: SportsClassDetailModalProps) {
  const { trainerEmployeeId } = useAuth();
  const sportsState = useAdminSportsState();
  const { notify } = useToast();
  const attendanceRecords = useSportsAttendanceRecords();
  const facilityAssignments = useSportsFacilityAssignments();
  const facilityReservations = useFacilityReservations();
  const monitorId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const [now, setNow] = useState(() => new Date());
  const [editingFacility, setEditingFacility] = useState(false);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [facilityError, setFacilityError] = useState<string | null>(null);
  const [relocation, setRelocation] = useState<{
    reservation: SportsReservation;
    clientName?: string;
  } | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const allFacilitySessions = useMemo(
    () => {
      if (!session) return [];
      const from = toLocalDateKey(parseLocalDateKey(session.date));
      const to = toLocalDateKey(addLocalDays(parseLocalDateKey(session.date), 21));
      return applyFacilityAssignments(
        getPublishedSportSessions(from, to, sportsState),
        facilityAssignments
      );
    },
    [session, facilityAssignments, sportsState]
  );

  if (!session) {
    return <Modal open={false} onClose={onClose} title="Detalle de la clase">{null}</Modal>;
  }

  const currentFacility = getCurrentFacility(session, facilityAssignments);
  const effectiveSession = currentFacility
    ? { ...session, court: currentFacility.name }
    : session;
  const occupancy = getSessionOccupancy(effectiveSession, reservations, now);
  const sport = SPORT_INFO[session.sport];
  const monitor = session.monitorId ? findEmployeeById(session.monitorId) : undefined;
  const timeStatus = TIME_STATUS[occupancy.timeStatus];
  const capacity = session.capacity;
  const knownCapacity = typeof capacity === "number";
  const capacityPct =
    typeof capacity === "number" && capacity > 0
      ? Math.min(100, Math.round((occupancy.booked / capacity) * 100))
      : 0;
  const isAssigned = Boolean(session.monitorId && session.monitorId === monitorId);
  const attendanceOpen = isAttendanceOpen(session, now);
  const canTakeAttendance = isAssigned && attendanceOpen;
  const attendanceSummary = getAttendanceSummary(
    session.id,
    occupancy.reservations,
    attendanceRecords
  );
  const facilityDefinition = getFacilityDefinition(session.sport);
  const currentFacilityLabel =
    currentFacility?.name ??
    (session.court?.trim() && session.court !== "Por asignar"
      ? session.court
      : "Sin instalación asignada");
  const legacyFacility =
    !currentFacility &&
    Boolean(session.court?.trim()) &&
    session.court !== "Por asignar";
  const canEditFacility =
    session.monitorId === monitorId &&
    combineLocalDateTime(session.date, session.end).getTime() > now.getTime();
  const facilityOptions = editingFacility
    ? getFacilityOptions(
        session,
        allFacilitySessions,
        facilityReservations,
        facilityAssignments
      )
    : [];
  const selectedFacility =
    facilityOptions.find(
      (option) => option.resource.id === selectedFacilityId
    ) ?? null;

  const openFacilityEditor = () => {
    setEditingFacility(true);
    setFacilityError(null);
    setSelectedFacilityId(currentFacility?.id ?? null);
  };

  const closeFacilityEditor = () => {
    setEditingFacility(false);
    setSelectedFacilityId(null);
    setFacilityError(null);
  };

  const assignFacility = () => {
    if (
      !selectedFacility ||
      !selectedFacility.available ||
      selectedFacility.current
    ) {
      return;
    }

    const result = setSportsFacilityAssignment({
      session,
      resourceId: selectedFacility.resource.id,
      allSessions: allFacilitySessions,
      facilityReservations,
      monitorId,
      now,
    });
    if (!result.ok) {
      setFacilityError(result.message);
      notify(result.message, "warning");
      return;
    }

    notify(
      currentFacility ? "Instalación actualizada" : "Instalación asignada",
      "success"
    );
    setEditingFacility(false);
    setSelectedFacilityId(null);
    setFacilityError(null);
  };

  const participants = occupancy.reservations
    .map((reservation) => ({
      reservation,
      client: clients.find((item) => item.id === reservation.ownerId),
      attendance: getAttendanceStatus(
        session.id,
        reservation.id,
        attendanceRecords
      ),
    }))
    .sort((a, b) => (a.client?.name ?? "").localeCompare(b.client?.name ?? "", "es"));

  const updateAttendance = (
    reservation: SportsReservation,
    status: SportsAttendanceStatus
  ) => {
    const result = setSportsAttendance({
      session,
      reservation,
      participants: occupancy.reservations,
      monitorId,
      status,
    });
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    if (status === "attended") notify("Asistencia guardada", "success");
    else if (status === "absent") notify("Ausencia guardada", "success");
    else notify("Asistencia marcada como pendiente", "info");
  };

  const markAllAsAttended = () => {
    const result = markAllSportsAttendanceAttended({
      session,
      participants: occupancy.reservations,
      monitorId,
    });
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    notify(
      `Asistencia guardada para ${result.count ?? 0} ${
        result.count === 1 ? "participante" : "participantes"
      }`,
      "success"
    );
  };

  const canRelocate = isAssigned && occupancy.timeStatus !== "finished";
  const canCancelSession = isAssigned && occupancy.timeStatus !== "finished";

  return (
    <>
    <Modal
      open
      onClose={onClose}
      title="Detalle de la clase"
      size="xl"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="error">{sport.name}</Badge>
              <Badge variant={timeStatus.variant}>{timeStatus.label}</Badge>
            </div>
            <h2 className="mt-2 text-xl font-extrabold text-stadio-black dark:text-white">
              {session.category} · {session.level}
            </h2>
            <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
              {formatDateLong(session.date)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <DetailItem icon={Clock} label="Horario" value={`${session.start}–${session.end}`} />
            <DetailItem icon={Timer} label="Duración" value={`${session.durationMinutes} min`} />
            <DetailItem
              icon={MapPin}
              label="Pista"
              value={currentFacilityLabel}
            />
            <DetailItem
              icon={User}
              label="Monitor"
              value={monitor?.name ?? "Monitor por asignar"}
            />
          </div>

          <div className="rounded-xl border border-gray-100 p-3.5 dark:border-white/10">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
                  Instalación
                </p>
                <p className="mt-1 text-sm font-bold text-stadio-black dark:text-white">
                  {currentFacilityLabel}
                </p>
                <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                  {currentFacility
                    ? `${facilityDefinition.name} · ${facilityKindLabel(currentFacility)}`
                    : legacyFacility
                      ? "La instalación registrada no está en el catálogo."
                      : "La clase todavía no tiene una pista asignada."}
                </p>
              </div>
              <Badge
                variant={currentFacility ? "success" : "warning"}
              >
                {currentFacility ? "Asignada" : legacyFacility ? "Sin catalogar" : "Pendiente"}
              </Badge>
            </div>

            {canEditFacility ? (
              <Button
                variant={currentFacility ? "secondary" : "primary"}
                size="sm"
                className="mt-3"
                onClick={openFacilityEditor}
              >
                <MapPin size={14} />{" "}
                {currentFacility ? "Cambiar instalación" : "Asignar instalación"}
              </Button>
            ) : (
              <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/40">
                {session.monitorId !== monitorId
                  ? "No puedes gestionar la instalación de una clase que no tienes asignada."
                  : "La clase ya ha finalizado; no se puede modificar su instalación."}
              </p>
            )}

            {editingFacility && canEditFacility && (
              <div className="mt-3 space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
                  Instalaciones compatibles · {facilityDefinition.name}
                </p>

                {facilityOptions.length === 0 ? (
                  <p className="text-xs text-stadio-gray dark:text-white/50">
                    No hay instalaciones compatibles para esta actividad.
                  </p>
                ) : (
                  <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                    {facilityOptions.map((option) => {
                      const selected = selectedFacilityId === option.resource.id;
                      const unavailable = !option.available && !option.current;
                      return (
                        <button
                          key={option.resource.id}
                          type="button"
                          disabled={unavailable}
                          aria-pressed={selected}
                          onClick={() => setSelectedFacilityId(option.resource.id)}
                          className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            selected
                              ? "border-stadio-red bg-stadio-red/5"
                              : "border-gray-100 hover:border-stadio-red/40 dark:border-white/10"
                          } ${unavailable ? "opacity-60" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-stadio-black dark:text-white">
                                {option.resource.name}
                              </p>
                              <p className="text-[10px] text-stadio-gray dark:text-white/50">
                                {facilityKindLabel(option.resource)} ·{" "}
                                {option.facilityType === "padel" ? "Pádel" : "Tenis"}
                              </p>
                              <p className="mt-0.5 text-[10px] text-stadio-gray dark:text-white/40">
                                {option.detail}
                              </p>
                            </div>
                            <Badge
                              variant={
                                option.current
                                  ? "info"
                                  : option.available
                                    ? "success"
                                    : "error"
                              }
                            >
                              {option.current
                                ? "Actual"
                                : option.available
                                  ? "Disponible"
                                  : "Ocupada"}
                            </Badge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {facilityOptions.length > 0 &&
                  !facilityOptions.some(
                    (option) => option.available && !option.current
                  ) && (
                    <p className="text-xs text-stadio-gray dark:text-white/50">
                      No hay otras instalaciones disponibles para este horario.
                    </p>
                  )}

                {facilityError && (
                  <p className="text-xs text-stadio-red">{facilityError}</p>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={closeFacilityEditor}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="sm"
                    disabled={
                      !selectedFacility ||
                      !selectedFacility.available ||
                      selectedFacility.current
                    }
                    onClick={assignFacility}
                  >
                    CONFIRMAR ASIGNACIÓN
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-100 p-3.5 dark:border-white/10">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">
                Ocupación
              </p>
              {knownCapacity ? (
                <Badge variant={occupancy.isFull ? "error" : "success"}>
                  {occupancy.isFull ? "Completa" : "Con plazas"}
                </Badge>
              ) : occupancy.unlimited ? (
                <Badge variant="neutral">Sin límite</Badge>
              ) : (
                <Badge variant="warning">Aforo por configurar</Badge>
              )}
            </div>

            <p className="mt-2 text-lg font-extrabold text-stadio-black dark:text-white">
              {knownCapacity
                ? `${occupancy.booked}/${session.capacity} plazas ocupadas`
                : `${occupancy.booked} participantes`}
            </p>
            <p className="text-xs text-stadio-gray dark:text-white/50">
              {knownCapacity
                ? `${occupancy.remaining} ${occupancy.remaining === 1 ? "plaza disponible" : "plazas disponibles"}`
                : occupancy.unlimited
                  ? "La clase no tiene un aforo máximo configurado."
                  : "El aforo máximo está pendiente de configurar."}
            </p>

            {knownCapacity && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                <div
                  className={`h-full rounded-full ${
                    occupancy.isFull ? "bg-stadio-red" : "bg-stadio-green"
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            )}

            {occupancy.needsAttention && (
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-stadio-amber-bg px-2.5 py-2 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                <span>{occupancy.attentionReasons.join(" · ")}</span>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-100 p-3.5 dark:border-white/10">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">
              <CalendarDays size={14} /> Estado de la clase
            </div>
            <p className="mt-1 text-sm font-bold text-stadio-black dark:text-white">
              {timeStatus.label}
            </p>
            <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
              {occupancy.timeStatus === "upcoming"
                ? "La sesión todavía no ha comenzado."
                : occupancy.timeStatus === "in_progress"
                  ? "La sesión está en curso."
                  : "La sesión ha finalizado."}
            </p>
            {canCancelSession && (
              <Button
                variant="danger"
                size="sm"
                className="mt-3 w-full"
                onClick={() => setCancelOpen(true)}
              >
                <XCircle size={14} /> CANCELAR CLASE
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={17} className="text-stadio-red" />
              <h3 className="text-sm font-bold text-stadio-black dark:text-white">Participantes</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canTakeAttendance && participants.length > 0 && (
                <button
                  type="button"
                  onClick={markAllAsAttended}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-stadio-red hover:underline"
                >
                  <CheckCheck size={13} /> Marcar todos como asistentes
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <AttendanceStat label="Inscritos" value={attendanceSummary.total} />
            <AttendanceStat
              label="Asistentes"
              value={attendanceSummary.attended}
              tone="success"
            />
            <AttendanceStat
              label="Ausentes"
              value={attendanceSummary.absent}
              tone="error"
            />
            <AttendanceStat
              label="Pendientes"
              value={attendanceSummary.pending}
              tone="neutral"
            />
          </div>

          {participants.length === 0 ? (
            <EmptyState
              title="Sin participantes"
              message="Todavía no hay reservas confirmadas para esta clase."
            />
          ) : (
            <div className="max-h-[46vh] space-y-1.5 overflow-y-auto pr-1">
              {participants.map(({ reservation, client, attendance }) => (
                <div
                  key={reservation.id}
                  className="rounded-xl border border-gray-100 px-3 py-2.5 dark:border-white/10"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ProfileAvatar
                      kind="client"
                      id={client?.id}
                      initials={client?.initials ?? "?"}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      {client ? (
                        <Link
                          to={`/trainer/members/${client.id}`}
                          className="block truncate text-sm font-bold text-stadio-black hover:text-stadio-red hover:underline dark:text-white"
                        >
                          {client.name}
                        </Link>
                      ) : (
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          Cliente no disponible
                        </p>
                      )}
                      <p className="truncate text-xs text-stadio-gray dark:text-white/50">
                        {client?.email || "Sin correo registrado"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-col gap-1.5 pl-10">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Badge variant="success">Reserva confirmada</Badge>
                      {canRelocate && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setRelocation({
                              reservation,
                              clientName: client?.name,
                            })
                          }
                        >
                          <ArrowRightLeft size={13} /> Reubicar
                        </Button>
                      )}
                    </div>
                    <AttendanceControls
                      status={attendance}
                      disabled={!canTakeAttendance}
                      onChange={(status) => updateAttendance(reservation, status)}
                    />
                    {canTakeAttendance && client && (session.sport === "padel" || session.sport === "tennis") && (
                      <ParticipantLevelAdjuster
                        clientId={client.id}
                        sport={session.sport}
                        sessionId={session.id}
                        sessionLabel={`${session.category} · ${session.level} · ${formatDateShort(session.date)} ${session.start}`}
                        coachId={monitorId}
                        coachName={monitor?.name ?? "Entrenador"}
                      />
                    )}
                    {canTakeAttendance && client && (
                      <ParticipantBehaviorAdjuster
                        clientId={client.id}
                        sessionId={session.id}
                        sessionLabel={`${SPORT_INFO[session.sport].name} · ${session.category} · ${session.level} · ${formatDateShort(session.date)} ${session.start}`}
                        coachId={monitorId}
                        coachName={monitor?.name ?? "Entrenador"}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
    {relocation && (
      <SportsRelocationModal
        session={session}
        reservation={relocation.reservation}
        clientName={relocation.clientName}
        sessions={allFacilitySessions}
        reservations={reservations}
        monitorId={monitorId}
        now={now}
        onClose={() => setRelocation(null)}
      />
    )}
    {cancelOpen && (
      <CancelSportSessionModal
        session={session}
        monitorId={monitorId}
        onClose={() => setCancelOpen(false)}
        onCancelled={onClose}
      />
    )}
    </>
  );
}

function AttendanceStat({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "success" | "error";
}) {
  const toneClass =
    tone === "success"
      ? "text-stadio-green"
      : tone === "error"
        ? "text-stadio-red"
        : "text-stadio-black dark:text-white";

  return (
    <div className="rounded-lg bg-stadio-gray-light px-2.5 py-2 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        {label}
      </p>
      <p className={`mt-0.5 text-lg font-extrabold ${toneClass}`}>{value}</p>
    </div>
  );
}

const ATTENDANCE_OPTIONS: {
  status: SportsAttendanceStatus;
  label: string;
  icon: typeof Clock;
}[] = [
  { status: "pending", label: "Pendiente", icon: Clock },
  { status: "attended", label: "Ha asistido", icon: Check },
  { status: "absent", label: "No ha asistido", icon: X },
];

function AttendanceControls({
  status,
  disabled,
  onChange,
}: {
  status: SportsAttendanceStatus;
  disabled: boolean;
  onChange: (status: SportsAttendanceStatus) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Estado de asistencia">
      {ATTENDANCE_OPTIONS.map(({ status: optionStatus, label, icon: Icon }) => {
        const active = status === optionStatus;
        const activeClass =
          optionStatus === "attended"
            ? "border-stadio-green/40 bg-stadio-green-bg text-stadio-green dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300"
            : optionStatus === "absent"
              ? "border-red-200 bg-red-50 text-stadio-red dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300"
              : "border-gray-300 bg-stadio-gray-light text-stadio-gray-dark dark:border-white/20 dark:bg-white/10 dark:text-white/70";
        const inactiveClass =
          "border-gray-200 text-stadio-gray hover:bg-stadio-gray-light dark:border-white/10 dark:text-white/50 dark:hover:bg-white/5";

        return (
          <button
            key={optionStatus}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(optionStatus)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              active ? activeClass : inactiveClass
            }`}
          >
            <Icon size={12} /> {label}
          </button>
        );
      })}
    </div>
  );
}

function ParticipantLevelAdjuster({
  clientId,
  sport,
  sessionId,
  sessionLabel,
  coachId,
  coachName,
}: {
  clientId: string;
  sport: "padel" | "tennis";
  sessionId: string;
  sessionLabel: string;
  coachId: string;
  coachName: string;
}) {
  const profile = useSportsProfile(clientId, sport);
  const levels = useSportsLevels(sport);
  const { notify } = useToast();
  const [pending, setPending] = useState<number | null>(null);
  const current = pending ?? profile.rating;
  const changed = pending !== null && Math.abs(pending - profile.rating) > 0.0001;

  const stepBy = (amount: number) => {
    const next = Math.round(Math.max(0, Math.min(7, current + amount)) * 100) / 100;
    setPending(Math.abs(next - profile.rating) > 0.0001 ? next : null);
  };

  const accept = () => {
    if (!changed || pending === null) return;
    const delta = Math.round((pending - profile.rating) * 10) / 10;
    const result = adjustPlayerSportLevel({
      clientId,
      sport,
      delta,
      coachId,
      coachName,
      sessionId,
      sessionLabel,
    });
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    notify(
      `Nivel actualizado: ${sportRatingLabel(sport, result.profile.rating, levels)}`,
      "success"
    );
    setPending(null);
  };

  const stepButton =
    "grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-gray-200 text-sm font-extrabold text-stadio-black transition-colors hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10";

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-gray-100 bg-stadio-gray-light/50 px-2 py-1.5 dark:border-white/10 dark:bg-white/5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        Nivel
      </span>
      <button
        type="button"
        onClick={() => stepBy(-0.1)}
        disabled={current <= 0}
        aria-label="Bajar nivel 0,1"
        title="Bajar 0,1"
        className={stepButton}
      >
        −
      </button>
      <span className="min-w-[130px] text-center text-[11px] font-bold text-stadio-black dark:text-white">
        {sportRatingLabel(sport, current, levels)}
      </span>
      <button
        type="button"
        onClick={() => stepBy(0.1)}
        disabled={current >= 7}
        aria-label="Subir nivel 0,1"
        title="Subir 0,1"
        className={stepButton}
      >
        +
      </button>
      {changed && pending !== null && (
        <span className="text-[11px] font-semibold text-stadio-red">
          {formatSportRating(profile.rating)} → {formatSportRating(pending)}
        </span>
      )}
      <Button size="sm" disabled={!changed} onClick={accept}>
        ACEPTAR
      </Button>
    </div>
  );
}

function ParticipantBehaviorAdjuster({
  clientId,
  sessionId,
  sessionLabel,
  coachId,
  coachName,
}: {
  clientId: string;
  sessionId: string;
  sessionLabel: string;
  coachId: string;
  coachName: string;
}) {
  const behavior = useClientBehavior(clientId);
  const { notify } = useToast();
  const [pending, setPending] = useState<number | null>(null);
  const current = pending ?? behavior.score;
  const changed = pending !== null && Math.abs(pending - behavior.score) > 0.0001;

  const stepBy = (amount: number) => {
    const next =
      Math.round(Math.max(1, Math.min(10, current + amount)) * 10) / 10;
    setPending(Math.abs(next - behavior.score) > 0.0001 ? next : null);
  };

  const accept = () => {
    if (!changed || pending === null) return;
    const delta = Math.round((pending - behavior.score) * 10) / 10;
    const result = adjustClientBehaviorScore({
      clientId,
      delta,
      coachId,
      coachName,
      sessionId,
      sessionLabel,
    });
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    notify(
      `Nota de comportamiento actualizada: ${formatBehaviorScore(result.profile.score)} / 10`,
      "success"
    );
    setPending(null);
  };

  const stepButton =
    "grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-gray-200 text-sm font-extrabold text-stadio-black transition-colors hover:bg-stadio-gray-light disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:text-white dark:hover:bg-white/10";

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-gray-100 bg-stadio-gray-light/50 px-2 py-1.5 dark:border-white/10 dark:bg-white/5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        Comportamiento
      </span>
      <button
        type="button"
        onClick={() => stepBy(-0.1)}
        disabled={current <= 1}
        aria-label="Bajar nota de comportamiento 0,1"
        title="Bajar 0,1"
        className={stepButton}
      >
        −
      </button>
      <span className="min-w-[160px] text-center text-[11px] font-bold text-stadio-black dark:text-white">
        {formatBehaviorScore(current)} · {behaviorLabelForScore(current)}
      </span>
      <button
        type="button"
        onClick={() => stepBy(0.1)}
        disabled={current >= 10}
        aria-label="Subir nota de comportamiento 0,1"
        title="Subir 0,1"
        className={stepButton}
      >
        +
      </button>
      {changed && pending !== null && (
        <span className="text-[11px] font-semibold text-stadio-red">
          {formatBehaviorScore(behavior.score)} → {formatBehaviorScore(pending)}
        </span>
      )}
      <Button size="sm" disabled={!changed} onClick={accept}>
        ACEPTAR
      </Button>
    </div>
  );
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-stadio-gray-light px-3 py-2 dark:bg-white/5">
      <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        <Icon size={12} /> {label}
      </p>
      <p className="mt-0.5 truncate text-xs font-bold text-stadio-black dark:text-white">{value}</p>
    </div>
  );
}
