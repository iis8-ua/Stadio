import { useMemo, useState } from "react";
import { ArrowRightLeft, CalendarDays, Clock, MapPin, User, Users } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Modal } from "../Modal";
import { useToast } from "../../hooks/useToast";
import { findEmployeeById } from "../../data/employees";
import { getSessionOccupancy } from "../../features/sports/sportsMonitorData";
import { relocateGroupClassReservation } from "../../features/sports/sportsReservations";
import { validateControlledBooking } from "../../features/sports/sportsLevels";
import { getSportsProfile } from "../../features/sports/sportsProfile";
import {
  getClientSexForRules,
  validateCategoryCompatibility,
} from "../../features/sports/sportsCategories";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { combineLocalDateTime, formatDateShort } from "../../utils/date";
import type { SportSession, SportsReservation } from "../../types";

interface SportsRelocationModalProps {
  session: SportSession;
  reservation: SportsReservation;
  clientName?: string;
  sessions: SportSession[];
  reservations: SportsReservation[];
  monitorId: string;
  now: Date;
  onClose: () => void;
}

export function SportsRelocationModal({
  session,
  reservation,
  clientName,
  sessions,
  reservations,
  monitorId,
  now,
  onClose,
}: SportsRelocationModalProps) {
  const { notify } = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const options = useMemo(() => {
    const nowMs = now.getTime();
    const playerProfile = getSportsProfile(reservation.ownerId, session.sport);
    const clientSex = getClientSexForRules(reservation.ownerId);
    return sessions
      .filter(
        (candidate) =>
          candidate.id !== session.id &&
          candidate.sport === session.sport &&
          !(candidate as { cancelled?: boolean }).cancelled &&
          combineLocalDateTime(candidate.date, candidate.start).getTime() > nowMs &&
          (!clientSex ||
            validateCategoryCompatibility(candidate.category, clientSex).ok)
      )
      .map((target) => ({
        target,
        occupancy: getSessionOccupancy(target, reservations, now),
      }))
      .filter(
        ({ target, occupancy }) =>
          !occupancy.isFull &&
          !reservations.some(
            (item) =>
              item.serviceType === "group_class" &&
              item.sessionId === target.id &&
              item.ownerId === reservation.ownerId
          ) &&
          (!playerProfile.questionnaireDone ||
            validateControlledBooking({
              sport: session.sport,
              sessionLevel: target.level,
              profile: playerProfile,
            }).ok)
      )
      .sort(
        (a, b) =>
          a.target.date.localeCompare(b.target.date) ||
          a.target.start.localeCompare(b.target.start)
      );
  }, [sessions, session, reservations, reservation.ownerId, now]);

  const selectedOption = options.find((option) => option.target.id === selectedId) ?? null;
  const sportName = SPORT_INFO[session.sport].name;

  const confirm = () => {
    if (!selectedOption) return;
    const result = relocateGroupClassReservation({
      reservationId: reservation.id,
      fromSession: session,
      toSession: selectedOption.target,
      monitorId,
      now,
    });
    if (!result.ok) {
      setError(result.message);
      notify(result.message, "warning");
      return;
    }
    notify(
      `${clientName ?? "Cliente"} reubicado a las ${selectedOption.target.start}–${selectedOption.target.end}`,
      "success"
    );
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={`Reubicar en clase de ${sportName.toLowerCase()}`} size="lg">
      <div className="space-y-4">
        <div className="rounded-xl border border-gray-100 bg-stadio-gray-light/60 p-3 text-xs dark:border-white/10 dark:bg-white/5">
          <p className="font-bold text-stadio-black dark:text-white">
            {clientName ?? "Cliente"}
          </p>
          <p className="mt-0.5 text-stadio-gray-dark dark:text-white/60">
            Clase actual: {session.category} · {session.level} · {formatDateShort(session.date)} ·{" "}
            {session.start}–{session.end}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-stadio-gray dark:text-white/50">
            <ArrowRightLeft size={12} /> Elige otra clase futura del mismo deporte con plazas
            disponibles y compatible con su nivel.
          </p>
        </div>

        {options.length === 0 ? (
          <EmptyState
            title="Sin clases compatibles"
            message="No hay otras clases futuras de este deporte con plazas disponibles y compatibles con el nivel del cliente."
          />
        ) : (
          <div className="max-h-[46vh] space-y-2 overflow-y-auto pr-1">
            {options.map(({ target, occupancy }) => {
              const selected = selectedId === target.id;
              const targetMonitor = target.monitorId
                ? findEmployeeById(target.monitorId)
                : undefined;
              const knownCapacity = typeof target.capacity === "number";
              return (
                <button
                  key={target.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setSelectedId(target.id);
                    setError("");
                  }}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? "border-stadio-red bg-stadio-red/5 ring-1 ring-stadio-red/20 dark:bg-stadio-red/10"
                      : "border-gray-100 bg-white hover:border-stadio-red/40 dark:border-white/10 dark:bg-white/5"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-extrabold text-stadio-black dark:text-white">
                        <Clock size={14} className="text-stadio-red" />
                        {target.start}–{target.end}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                        {target.category} · {target.level}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stadio-gray dark:text-white/50">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={11} /> {formatDateShort(target.date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={11} /> {target.court || "Pista por asignar"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <User size={11} /> {targetMonitor?.name ?? "Monitor por asignar"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={11} />
                          {knownCapacity
                            ? `${occupancy.booked}/${target.capacity} ocupadas`
                            : `${occupancy.booked} inscritos`}
                        </span>
                      </p>
                    </div>
                    <Badge variant="success">
                      {knownCapacity && occupancy.remaining !== null
                        ? `${occupancy.remaining} ${occupancy.remaining === 1 ? "plaza libre" : "plazas libres"}`
                        : occupancy.unlimited
                          ? "Sin límite"
                          : "Con plazas"}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
          <Button variant="ghost" onClick={onClose}>
            CANCELAR
          </Button>
          <Button disabled={!selectedOption} onClick={confirm}>
            CONFIRMAR REUBICACIÓN
          </Button>
        </div>
      </div>
    </Modal>
  );
}
