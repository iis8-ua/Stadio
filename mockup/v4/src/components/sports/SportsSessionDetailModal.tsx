import { Eye, Pencil, XCircle } from "lucide-react";
import { Modal } from "../Modal";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { clients } from "../../data/users";
import { findEmployeeById } from "../../data/employees";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import type { AdminSportSession } from "../../features/sports/adminSportsStore";
import {
  getAttendanceStatus,
  type SportsAttendanceRecord,
} from "../../features/sports/sportsAttendance";
import { getSessionReservations } from "../../features/sports/sportsMonitorData";
import { formatDateShort } from "../../utils/date";
import type { SportSession, SportsReservation } from "../../types";

type SessionStatus = "scheduled" | "in_progress" | "finished" | "cancelled";

const SESSION_STATUS_META: Record<
  SessionStatus,
  { label: string; variant: "info" | "warning" | "success" | "error" | "neutral" }
> = {
  scheduled: { label: "Programada", variant: "info" },
  in_progress: { label: "En curso", variant: "warning" },
  finished: { label: "Finalizada", variant: "neutral" },
  cancelled: { label: "Cancelada", variant: "error" },
};

const ATTENDANCE_META: Record<
  ReturnType<typeof getAttendanceStatus>,
  { label: string; variant: "neutral" | "success" | "error" }
> = {
  pending: { label: "Pendiente", variant: "neutral" },
  attended: { label: "Ha asistido", variant: "success" },
  absent: { label: "No ha asistido", variant: "error" },
};

function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(":").map(Number);
  const total = hours * 60 + mins + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function sessionEnd(session: SportSession): string {
  return session.end ?? addMinutes(session.start, session.durationMinutes);
}

function sessionStatus(session: AdminSportSession, now: Date = new Date()): SessionStatus {
  if (session.cancelled) return "cancelled";
  const start = new Date(`${session.date}T${session.start}:00`);
  const end = new Date(`${session.date}T${sessionEnd(session)}:00`);
  if (now.getTime() < start.getTime()) return "scheduled";
  if (now.getTime() < end.getTime()) return "in_progress";
  return "finished";
}

function participantsFor(session: SportSession, reservations: SportsReservation[]) {
  return getSessionReservations(session.id, reservations);
}

interface SportsSessionDetailModalProps {
  session: AdminSportSession | null;
  reservations: SportsReservation[];
  attendance: SportsAttendanceRecord[];
  onClose: () => void;
  onEdit?: () => void;
  onCancel?: () => void;
  onViewParticipants?: () => void;
}

export function SportsSessionDetailModal({
  session,
  reservations,
  attendance,
  onClose,
  onEdit,
  onCancel,
  onViewParticipants,
}: SportsSessionDetailModalProps) {
  if (!session) return null;
  const participants = participantsFor(session, reservations);
  const booked = participants.length;
  const capacity = session.capacity;
  const status = sessionStatus(session);
  return (
    <Modal open onClose={onClose} title="Detalle de la sesión" size="lg">
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-stadio-red to-red-800 p-5 text-white">
          <p className="text-xs text-white/70">{formatDateShort(session.date)} · {session.start}–{sessionEnd(session)} · {session.durationMinutes} min</p>
          <h3 className="mt-2 text-2xl font-extrabold">{SPORT_INFO[session.sport].name} · {session.category}</h3>
          <p className="mt-1 text-sm text-white/75">{session.level} · {session.monitorId ? findEmployeeById(session.monitorId)?.name : "Monitor por asignar"}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <InfoBox label="Instalación" value={session.court} />
          <InfoBox label="Capacidad" value={String(capacity ?? "Sin límite")} />
          <InfoBox label="Ocupadas" value={String(booked)} />
          <InfoBox label="Disponibles" value={capacity === null || capacity === undefined ? "—" : String(Math.max(0, capacity - booked))} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={SESSION_STATUS_META[status].variant} dot>{SESSION_STATUS_META[status].label}</Badge>
          {booked === 0 && <Badge variant="neutral">Sin reservas</Badge>}
          {status !== "cancelled" && (onEdit || onCancel) && (
            <>
              {onEdit && <Button size="sm" variant="secondary" onClick={onEdit}><Pencil size={14} /> Editar</Button>}
              {onCancel && <Button size="sm" variant="danger" onClick={onCancel}><XCircle size={14} /> Cancelar sesión</Button>}
            </>
          )}
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-stadio-gray">Participantes ({booked})</p>
            {onViewParticipants && (
              <Button size="sm" variant="ghost" onClick={onViewParticipants}><Eye size={14} /> Ver reservas</Button>
            )}
          </div>
          {participants.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">Sin participantes inscritos.</p>
          ) : (
            <div className="max-h-64 space-y-1.5 overflow-y-auto">
              {participants.map((reservation) => {
                const client = clients.find((item) => item.id === reservation.ownerId);
                const attendanceStatus = getAttendanceStatus(session.id, reservation.id, attendance);
                return (
                  <div key={reservation.id} className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-bold text-stadio-black dark:text-white">{client?.name ?? "Cliente"}</p>
                      {client && <p className="text-xs text-stadio-gray">{client.email}</p>}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="success" dot>Confirmada</Badge>
                      <Badge variant={ATTENDANCE_META[attendanceStatus].variant}>{ATTENDANCE_META[attendanceStatus].label}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wide text-stadio-gray">{label}</p>
      <p className="mt-1 text-sm font-extrabold text-stadio-black dark:text-white">{value}</p>
    </div>
  );
}
