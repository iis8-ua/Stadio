import { useNavigate } from "react-router-dom";
import { Modal } from "./Modal";
import { fmtShortDate, getEnrolledMembers } from "../data/classes";
import { findClientByName } from "../data/users";
import type { GymClass } from "../types";

interface ClassAttendeesModalProps {
  gymClass: GymClass | null;
  onClose: () => void;
}

/** Lista de asistentes de una clase para el portal del instructor. */
export function ClassAttendeesModal({ gymClass, onClose }: ClassAttendeesModalProps) {
  const navigate = useNavigate();
  const members = gymClass
    ? getEnrolledMembers(gymClass.id, gymClass.day, gymClass.booked)
    : [];

  return (
    <Modal
      open={gymClass !== null}
      onClose={onClose}
      title={`Asistentes · ${gymClass?.name ?? ""}`}
    >
      {gymClass && (
        <div className="space-y-3">
          <p className="text-xs text-stadio-gray dark:text-white/50">
            {fmtShortDate(gymClass.date)} · {gymClass.time} · {gymClass.booked}/{gymClass.capacity} plazas
          </p>
          {members.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              Todavía no hay asistentes registrados.
            </p>
          ) : (
            <div className="space-y-1.5">
              {members.map((member) => {
                const client = findClientByName(member.name);
                return (
                  <div
                    key={`${member.id}-${member.name}`}
                    className="flex items-center justify-between rounded-xl border border-gray-100 px-3 py-2 dark:border-white/10"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: member.color }}
                      >
                        {member.initials}
                      </span>
                      {client ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/trainer/members/${client.id}`)}
                          className="text-sm font-bold text-stadio-red hover:underline"
                        >
                          {member.name}
                        </button>
                      ) : (
                        <span className="text-sm font-bold text-stadio-black dark:text-white">
                          {member.name}
                        </span>
                      )}
                    </div>
                    {client && <span className="text-xs text-stadio-gray">{client.email}</span>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
