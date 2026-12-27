import { useState } from "react";
import { useParams } from "react-router-dom";
import { Clock, User, MapPin, Users, CheckCircle2, CalendarCheck, Dumbbell, Lock } from "lucide-react";
import { Card, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { BackButton } from "../../components/BackButton";
import { ErrorState } from "../../components/EmptyState";
import { Confirmation } from "../../components/Confirmation";
import { classTypes, classSessions, resolveGymClasses, fmtShortDate, fmtMonthYear } from "../../data/classes";
import { getBookings, isClassBooked, addBooking, cancelBooking } from "../../features/bookings/clientBookings";
import { getClassMaterials } from "../../features/classes/classMaterials";
import {
  CLASS_BOOKING_WINDOW_MESSAGE,
  isClassDateWithinBookingWindow,
} from "../../features/classes/classBookingWindow";
import { isEmailVerified } from "../../features/profile/clientProfile";
import { useCurrentClient } from "../../features/auth/useCurrentClient";
import { addonForClass, getMembershipAddon } from "../../features/membership/membershipConfig";
import { useClientMembership } from "../../features/membership/membershipStore";
import { useToast } from "../../hooks/useToast";
import { combineLocalDateTime } from "../../utils/date";

export function ClientClassDetail() {
  const { id } = useParams();
  const { notify } = useToast();
  const c = resolveGymClasses(classTypes, classSessions).find((g) => g.id === id);

  const [booked, setBooked] = useState(() => (c ? isClassBooked(c.id, c.day) : false));
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [now] = useState(() => Date.now());
  const client = useCurrentClient();
  const membership = useClientMembership(client.id);

  if (!c) return <ErrorState title="Clase no encontrada" />;

  const isFull = c.booked >= c.capacity;
  const isPastClass = combineLocalDateTime(c.date, c.time).getTime() <= now;
  const isBeyondBookingWindow = !isClassDateWithinBookingWindow(c.date, new Date(now));
  const materials = getClassMaterials(c.id, c.materials ?? []);
  const requiredAddon = addonForClass(c.name) ?? addonForClass(c.id);
  const requiredLabel = requiredAddon
    ? getMembershipAddon(requiredAddon)?.label ?? requiredAddon
    : null;
  const hasAccess = !requiredAddon || membership.addons.includes(requiredAddon);

  const handleBook = () => {
    if (isPastClass) {
      notify("No puedes reservar una clase que ya ha comenzado o finalizado.", "warning");
      return;
    }
    if (isBeyondBookingWindow) {
      notify(CLASS_BOOKING_WINDOW_MESSAGE, "warning");
      return;
    }
    if (requiredAddon && !hasAccess) {
      notify(
        `Necesitas el complemento ${requiredLabel} para reservar esta clase. Actívalo en recepción.`,
        "warning"
      );
      return;
    }
    if (!isEmailVerified(client.id)) {
      notify("Verifica tu correo electrónico para poder reservar (RF-97)", "warning");
      return;
    }
    addBooking({
      id: `b-${Date.now()}`,
      classId: c.id,
      className: c.name,
      day: c.day,
      date: c.date,
      time: c.time,
      trainer: c.trainer,
      month: fmtMonthYear(c.date),
      status: "confirmed",
    });
    setBooked(true);
    notify("Reserva confirmada");
  };

  const handleCancel = () => {
    const booking = getBookings().find(
      (b) => b.classId === c.id && b.day === c.day && b.status === "confirmed"
    );
    if (booking) cancelBooking(booking.id);
    setBooked(false);
    setConfirmCancel(false);
    notify("Reserva cancelada", "info");
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <BackButton />

      <Card>
        <div className="bg-gradient-to-br from-stadio-red to-red-800 p-5">
          <Badge variant="neutral">{fmtShortDate(c.date)} · {c.time}</Badge>
          <h1 className="mt-3 text-2xl font-extrabold text-white">{c.name}</h1>
          <p className="mt-1 text-sm text-white/70">{c.duration}</p>
        </div>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-stadio-gray-light dark:bg-white/5 p-3">
              <Clock size={18} className="text-stadio-red" />
              <div>
                <p className="text-xs text-stadio-gray">Hora</p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{c.time}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-stadio-gray-light dark:bg-white/5 p-3">
              <User size={18} className="text-stadio-red" />
              <div>
                <p className="text-xs text-stadio-gray">Monitor/instructor</p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{c.trainer}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-stadio-gray-light dark:bg-white/5 p-3">
              <MapPin size={18} className="text-stadio-red" />
              <div>
                <p className="text-xs text-stadio-gray">Sala</p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{c.room}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-stadio-gray-light dark:bg-white/5 p-3">
              <Users size={18} className="text-stadio-red" />
              <div>
                <p className="text-xs text-stadio-gray">Plazas</p>
                <p className="text-sm font-bold text-stadio-black dark:text-white">{c.booked}/{c.capacity}</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-stadio-black dark:text-white">Descripción</h3>
            <p className="mt-1 text-sm text-stadio-gray-dark dark:text-white/60">{c.description}</p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-stadio-black dark:text-white">
              Material / equipamiento
            </h3>
            {materials.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {materials.map((material) => (
                  <span
                    key={material}
                    className="inline-flex items-center gap-1 rounded-full bg-stadio-red/10 px-2.5 py-1 text-xs font-bold text-stadio-red"
                  >
                    <Dumbbell size={12} /> {material}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
                Sin material registrado.
              </p>
            )}
          </div>

          {booked ? (
            <div className="rounded-xl border border-green-100 dark:border-green-900/40 bg-green-50/60 dark:bg-green-950/20 p-4">
              <div className="flex items-center gap-2 font-bold text-stadio-green">
                <CheckCircle2 size={20} />
                Reserva confirmada
              </div>
              <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                Tienes tu plaza reservada para el {fmtShortDate(c.date)} a las {c.time} con {c.trainer}.
              </p>
              <Button variant="danger" className="mt-3" size="sm" onClick={() => setConfirmCancel(true)}>
                CANCELAR RESERVA
              </Button>
            </div>
          ) : isPastClass ? (
            <div className="rounded-xl border border-gray-200 bg-stadio-gray-light p-4 text-center dark:border-white/10 dark:bg-white/5">
              <p className="font-bold text-stadio-gray-dark dark:text-white/70">Clase finalizada</p>
              <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                No se pueden reservar clases que ya han comenzado o finalizado.
              </p>
            </div>
          ) : isBeyondBookingWindow ? (
            <div className="rounded-xl border border-gray-200 bg-stadio-gray-light p-4 text-center dark:border-white/10 dark:bg-white/5">
              <p className="font-bold text-stadio-gray-dark dark:text-white/70">Fuera del plazo de reserva</p>
              <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                {CLASS_BOOKING_WINDOW_MESSAGE}
              </p>
            </div>
          ) : isFull ? (
            <div className="rounded-xl border border-red-100 dark:border-red-900/40 bg-red-50/60 dark:bg-red-950/20 p-4 text-center">
              <p className="font-bold text-stadio-red">Clase completa</p>
              <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                No quedan plazas disponibles en esta sesión.
              </p>
            </div>
          ) : requiredAddon && !hasAccess ? (
            <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4 text-center dark:border-amber-900/40 dark:bg-amber-950/20">
              <p className="inline-flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
                <Lock size={16} /> Disponible con el complemento {requiredLabel}
              </p>
              <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                Tu tipo de socio actual no incluye esta clase. Puedes activar el complemento en recepción.
              </p>
            </div>
          ) : (
            <Button size="lg" className="w-full" onClick={handleBook}>
              <CalendarCheck size={18} />
              RESERVAR
            </Button>
          )}
        </CardBody>
      </Card>

      <Confirmation
        open={confirmCancel}
        title="Cancelar reserva"
        message={`¿Seguro que quieres cancelar tu plaza en ${c.name}?`}
        confirmLabel="Sí, cancelar"
        cancelLabel="No"
        onConfirm={handleCancel}
        onCancel={() => setConfirmCancel(false)}
        danger
      />
    </div>
  );
}