import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock,
  Dumbbell,
  XCircle,
} from "lucide-react";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody } from "../../components/Card";
import { EmptyState } from "../../components/EmptyState";
import { Field, Textarea } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { useAuth } from "../../features/auth/authContext";
import { useClients } from "../../features/clients/clientsStore";
import {
  confirmPersonalTrainingSession,
  rejectPersonalTrainingSession,
  usePersonalTrainingSessions,
} from "../../features/personalTraining/personalTrainingBooking";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { useToast } from "../../hooks/useToast";
import { combineLocalDateTime, formatDateLong } from "../../utils/date";
import type {
  PersonalTrainingSession,
  PersonalTrainingSessionStatus,
} from "../../types";

type SessionFilter = "pending" | "confirmed" | "rejected" | "all";

const FILTERS: { id: SessionFilter; label: string }[] = [
  { id: "pending", label: "Pendientes" },
  { id: "confirmed", label: "Confirmadas" },
  { id: "rejected", label: "Rechazadas" },
  { id: "all", label: "Todas" },
];

const STATUS_META: Record<
  PersonalTrainingSessionStatus,
  { label: string; variant: "warning" | "success" | "error" }
> = {
  pending: { label: "Pendiente", variant: "warning" },
  confirmed: { label: "Confirmada", variant: "success" },
  rejected: { label: "Rechazada", variant: "error" },
};

function sessionTimestamp(session: PersonalTrainingSession): number {
  return combineLocalDateTime(session.date, session.start).getTime();
}

function sessionStatus(session: PersonalTrainingSession): PersonalTrainingSessionStatus {
  return session.status ?? "confirmed";
}

export function TrainerSessionsPage() {
  const { trainerEmployeeId } = useAuth();
  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const sessions = usePersonalTrainingSessions();
  const clients = useClients();
  const { notify } = useToast();
  const [filter, setFilter] = useState<SessionFilter>("pending");
  const [now] = useState(() => Date.now());
  const [rejecting, setRejecting] = useState<PersonalTrainingSession | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const mine = useMemo(
    () =>
      sessions
        .filter((session) => session.trainerId === currentTrainerId)
        .sort((a, b) => sessionTimestamp(a) - sessionTimestamp(b)),
    [sessions, currentTrainerId]
  );

  const pending = mine.filter((session) => sessionStatus(session) === "pending");
  const confirmed = mine.filter((session) => sessionStatus(session) === "confirmed");
  const rejected = mine.filter((session) => sessionStatus(session) === "rejected");
  const visible =
    filter === "pending"
      ? pending
      : filter === "confirmed"
        ? confirmed
        : filter === "rejected"
          ? rejected
          : mine;

  const confirmSession = (session: PersonalTrainingSession) => {
    const result = confirmPersonalTrainingSession(session.id, currentTrainerId);
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    notify("Sesión confirmada. Se ha avisado al cliente.", "success");
  };

  const openReject = (session: PersonalTrainingSession) => {
    setRejecting(session);
    setRejectReason("");
  };

  const closeReject = () => {
    setRejecting(null);
    setRejectReason("");
  };

  const confirmReject = () => {
    if (!rejecting) return;
    const result = rejectPersonalTrainingSession(
      rejecting.id,
      currentTrainerId,
      rejectReason
    );
    if (!result.ok) {
      notify(result.message, "warning");
      return;
    }
    notify("Solicitud rechazada. Se ha avisado al cliente.", "info");
    closeReject();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Sesiones
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Solicitudes y sesiones de entrenamiento personal y check-up.
        </p>
      </div>

      <Card>
        <CardBody className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => {
              const count =
                item.id === "pending"
                  ? pending.length
                  : item.id === "confirmed"
                    ? confirmed.length
                    : item.id === "rejected"
                      ? rejected.length
                      : mine.length;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  aria-pressed={filter === item.id}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                    filter === item.id
                      ? "bg-stadio-red text-white"
                      : "bg-stadio-gray-light text-stadio-gray-dark hover:bg-gray-200 dark:bg-white/10 dark:text-white/60 dark:hover:bg-white/15"
                  }`}
                >
                  {item.label} ({count})
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {visible.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              title={
                filter === "pending"
                  ? "Sin solicitudes pendientes"
                  : filter === "confirmed"
                    ? "Sin sesiones confirmadas"
                    : filter === "rejected"
                      ? "Sin solicitudes rechazadas"
                      : "Sin sesiones"
              }
              message={
                filter === "pending"
                  ? "Cuando un cliente solicite una sesión contigo, aparecerá aquí para que la confirmes o rechaces."
                  : "No hay sesiones que coincidan con este filtro."
              }
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((session) => {
            const client = clients.find((item) => item.id === session.clientId);
            const isCheckup = session.serviceType === "checkup";
            const status = sessionStatus(session);
            const meta = STATUS_META[status];
            const isPast = sessionTimestamp(session) < now;
            return (
              <Card key={session.id}>
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
                      {isCheckup ? <Activity size={20} /> : <Dumbbell size={20} />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <ProfileAvatar
                          kind="client"
                          id={client?.id}
                          initials={client?.initials ?? "?"}
                          size="sm"
                        />
                        <p className="truncate text-sm font-extrabold text-stadio-black dark:text-white">
                          {client?.name ?? "Cliente"}
                        </p>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stadio-gray-dark dark:text-white/60">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays size={13} className="text-stadio-red" />{" "}
                          {formatDateLong(session.date)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} className="text-stadio-red" /> {session.start}–
                          {session.end}
                        </span>
                        <span>{session.durationMinutes} min</span>
                        <span>{isCheckup ? "Check-up" : "Entrenamiento personal"}</span>
                      </div>
                      {status === "rejected" && session.rejectionReason && (
                        <p className="mt-1.5 text-xs font-semibold text-stadio-red">
                          Motivo: {session.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    <Badge variant={meta.variant} dot>
                      {meta.label}
                    </Badge>
                    {status === "confirmed" && (
                      <Badge variant={isPast ? "neutral" : "info"} dot>
                        {isPast ? "Finalizada" : "Próxima"}
                      </Badge>
                    )}
                    {status === "pending" && (
                      <>
                        <Button size="sm" onClick={() => confirmSession(session)}>
                          <CheckCircle2 size={14} /> Confirmar
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => openReject(session)}
                        >
                          <XCircle size={14} /> Rechazar
                        </Button>
                      </>
                    )}
                    <Link to={`/trainer/members/${session.clientId}`}>
                      <Button variant="secondary" size="sm">
                        VER
                      </Button>
                    </Link>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={rejecting !== null}
        onClose={closeReject}
        title="Rechazar solicitud"
      >
        {rejecting && (
          <div className="space-y-4">
            <p className="text-sm text-stadio-gray-dark dark:text-white/60">
              ¿Seguro que quieres rechazar la solicitud del{" "}
              {formatDateLong(rejecting.date)} de {rejecting.start} a {rejecting.end}?
              Se avisará al cliente.
            </p>
            <Field label="Motivo (opcional)">
              <Textarea
                rows={3}
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                placeholder="Ej. No tengo disponibilidad en ese horario."
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={closeReject}>
                CANCELAR
              </Button>
              <Button variant="danger" onClick={confirmReject}>
                RECHAZAR SOLICITUD
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
