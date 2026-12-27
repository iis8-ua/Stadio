import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowRightLeft, CalendarDays, Clock, MapPin } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Modal } from "../Modal";
import { ProfileAvatar } from "../ProfileAvatar";
import { SportsRelocationModal } from "./SportsRelocationModal";
import { clients } from "../../data/users";
import { findEmployeeById } from "../../data/employees";
import { useToast } from "../../hooks/useToast";
import {
  cancelAdminSportSession,
  getPublishedSportSessions,
  useAdminSportsState,
} from "../../features/sports/adminSportsStore";
import {
  applyFacilityAssignments,
  useSportsFacilityAssignments,
} from "../../features/sports/sportsFacilityAssignments";
import {
  getSessionReservations,
} from "../../features/sports/sportsMonitorData";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { addLocalDays, formatDateLong, parseLocalDateKey, toLocalDateKey } from "../../utils/date";
import type { SportSession, SportsReservation } from "../../types";

interface CancelSportSessionModalProps {
  session: SportSession;
  monitorId: string;
  onClose: () => void;
  onCancelled?: () => void;
}

export function CancelSportSessionModal({
  session,
  monitorId,
  onClose,
  onCancelled,
}: CancelSportSessionModalProps) {
  const { notify } = useToast();
  const reservations = useSportsReservations();
  const sportsState = useAdminSportsState();
  const facilityAssignments = useSportsFacilityAssignments();
  const [now, setNow] = useState(() => new Date());
  const [relocating, setRelocating] = useState<{
    reservation: SportsReservation;
    clientName?: string;
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const participants = useMemo(
    () =>
      getSessionReservations(session.id, reservations)
        .map((reservation) => ({
          reservation,
          client: clients.find((item) => item.id === reservation.ownerId),
        }))
        .sort((a, b) => (a.client?.name ?? "").localeCompare(b.client?.name ?? "", "es")),
    [session.id, reservations]
  );

  const rangeEnd = useMemo(
    () => toLocalDateKey(addLocalDays(parseLocalDateKey(session.date), 21)),
    [session.date]
  );
  const candidateSessions = useMemo(
    () =>
      applyFacilityAssignments(
        getPublishedSportSessions(session.date, rangeEnd, sportsState).filter(
          (candidate) =>
            candidate.id !== session.id && candidate.sport === session.sport
        ),
        facilityAssignments
      ),
    [session.date, session.id, session.sport, rangeEnd, sportsState, facilityAssignments]
  );

  const confirmCancel = () => {
    if (participants.length > 0) {
      setError("Reubica primero a todos los participantes en otras clases disponibles.");
      return;
    }
    cancelAdminSportSession(session.id);
    notify("Clase cancelada.", "success");
    onCancelled?.();
    onClose();
  };

  const monitor = session.monitorId ? findEmployeeById(session.monitorId) : undefined;

  return (
    <>
      <Modal open onClose={onClose} title="Cancelar clase" size="lg">
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/60 p-3.5 text-xs dark:border-white/10 dark:bg-white/5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="error">{SPORT_INFO[session.sport].name}</Badge>
              <p className="text-sm font-extrabold text-stadio-black dark:text-white">
                {session.category} · {session.level}
              </p>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-stadio-gray-dark dark:text-white/60">
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={12} /> {formatDateLong(session.date)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {session.start}–{session.end}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {session.court || "Pista por asignar"}
              </span>
              <span>Monitor: {monitor?.name ?? "Por asignar"}</span>
            </div>
          </div>

          {participants.length > 0 ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-stadio-amber-bg px-3.5 py-3 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-bold">
                  Hay {participants.length}{" "}
                  {participants.length === 1 ? "cliente inscrito" : "clientes inscritos"}.
                </p>
                <p className="mt-0.5">
                  Debes reubicar a todos los participantes en otras clases disponibles antes de
                  cancelar. Al confirmar la cancelación, la pista quedará libre para una reserva
                  normal.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-green-100 bg-stadio-green-bg px-3.5 py-3 text-xs text-stadio-green dark:border-green-900/40 dark:bg-green-950/20 dark:text-green-300">
              No hay clientes inscritos. Puedes cancelar la clase directamente: la pista
              quedará libre para reservar.
            </div>
          )}

          {participants.length > 0 ? (
            <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-1">
              {participants.map(({ reservation, client }) => (
                <div
                  key={reservation.id}
                  className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ProfileAvatar
                      kind="client"
                      id={client?.id}
                      initials={client?.initials ?? "?"}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-stadio-black dark:text-white">
                        {client?.name ?? "Cliente no disponible"}
                      </p>
                      <p className="truncate text-xs text-stadio-gray dark:text-white/50">
                        {client?.email ?? "Sin correo registrado"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="shrink-0 self-start sm:self-center"
                    onClick={() =>
                      setRelocating({ reservation, clientName: client?.name })
                    }
                  >
                    <ArrowRightLeft size={13} /> Reubicar
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Sin participantes pendientes"
              message="Todos los inscritos están reubicados o la clase no tenía reservas."
            />
          )}

          {error && (
            <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs font-semibold text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
              {error}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <Button variant="ghost" onClick={onClose}>
              VOLVER
            </Button>
            <Button
              variant="danger"
              disabled={participants.length > 0}
              onClick={confirmCancel}
            >
              CONFIRMAR CANCELACIÓN
            </Button>
          </div>
        </div>
      </Modal>

      {relocating && (
        <SportsRelocationModal
          session={session}
          reservation={relocating.reservation}
          clientName={relocating.clientName}
          sessions={candidateSessions}
          reservations={reservations}
          monitorId={monitorId}
          now={now}
          onClose={() => {
            setRelocating(null);
            setError("");
          }}
        />
      )}
    </>
  );
}
