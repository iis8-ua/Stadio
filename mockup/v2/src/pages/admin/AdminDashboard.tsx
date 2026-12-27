import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronRight,
  Eye,
  History,
  ShieldCheck,
  Ticket,
  Trophy,
  UserCog,
  UserPlus,
  Users,
  Wrench,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { StatCard } from "../../components/StatCard";
import { Badge } from "../../components/Badge";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { ClassDetailModal } from "../../components/ClassDetailModal";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import {
  classTypes,
  classSessions,
  resolveGymClasses,
  dateToKey,
  fmtDayShort,
} from "../../data/classes";
import { clients } from "../../data/users";
import { employees } from "../../data/employees";
import { useFacilityReservations } from "../../features/facilities/reservations";
import { useSportsReservations } from "../../features/sports/sportsReservations";
import { useGymSettings } from "../../features/settings/gymSettings";
import { useEquipmentState, useIncidentState } from "../../features/facilities/facilitiesStore";
import { isIncidentActive, severityRank, severityVariant } from "../../features/facilities/incidents";
import {
  latestRecord,
  recordsForDate,
  totalPeople,
} from "../../features/facilities/occupancyData";
import { useOccupancyRecords } from "../../features/facilities/occupancyStore";
import { useAuditLog } from "../../features/settings/auditLog";
import { useCommunityActivity } from "../../features/community/communityStore";
import {
  buildUpcomingReservations,
  classStatus,
  countTodayReservations,
  type DashboardClassStatus,
  type DashboardReservation,
} from "../../features/dashboard/dashboardData";
import type { GymClass, Incident } from "../../types";

const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

const CLASS_STATUS: Record<DashboardClassStatus, { label: string; variant: "success" | "info" | "warning" | "neutral" }> = {
  scheduled: { label: "Programada", variant: "info" },
  live: { label: "En curso", variant: "success" },
  finished: { label: "Finalizada", variant: "neutral" },
  cancelled: { label: "Cancelada", variant: "warning" },
};

const ACTIVITY_LABEL: Record<string, string> = {
  challenge_completed: "Reto completado",
  achievement: "Logro conseguido",
  level_up: "Subida de nivel",
  goal: "Objetivo alcanzado",
  streak: "Racha de entrenamiento",
};

function joinedTime(joined: string): number {
  const [day, month, year] = joined.split(" ");
  const m = MESES.indexOf(month);
  if (m === -1) return 0;
  return new Date(Number(year), m, Number(day)).getTime();
}

function formatDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function activityMeta(action: string): { icon: typeof Users; href: string } {
  if (action === "Clientes") return { icon: UserPlus, href: "/admin/clients" };
  if (action === "Empleados") return { icon: UserCog, href: "/admin/employees" };
  if (action === "Clases") return { icon: CalendarDays, href: "/admin/classes" };
  if (action === "Reservas") return { icon: Ticket, href: "/admin/bookings" };
  if (action === "Promociones") return { icon: BarChart3, href: "/admin/promotions" };
  if (action === "Instalaciones" || action === "Incidencias") return { icon: Wrench, href: "/admin/facilities" };
  return { icon: ShieldCheck, href: "/admin/settings" };
}

export function AdminDashboard() {
  const navigate = useNavigate();
  const settings = useGymSettings();
  const [now] = useState(() => new Date());
  const todayKey = dateToKey(now);
  const gymClasses = resolveGymClasses(classTypes, classSessions);
  const todayClasses = gymClasses
    .filter((gymClass) => gymClass.date === todayKey)
    .filter((gymClass) => classStatus(gymClass, now) !== "cancelled")
    .sort((a, b) => a.time.localeCompare(b.time));
  const activeEmployees = employees.filter((employee) => employee.status === "Activo");
  const facilityReservations = useFacilityReservations();
  const sportsReservations = useSportsReservations();
  const reservationsToday = countTodayReservations(facilityReservations, sportsReservations, todayKey, now);
  const upcomingReservations = useMemo(
    () => buildUpcomingReservations(facilityReservations, sportsReservations, clients, now, 5),
    [facilityReservations, sportsReservations, now]
  );
  const equipment = useEquipmentState();
  const incidents = useIncidentState();
  const openIncidents = incidents.filter(isIncidentActive);
  const availableEquipment = equipment.filter((item) => item.status === "Disponible").length;
  const maintenanceEquipment = equipment.filter((item) => item.status === "Mantenimiento").length;
  const outEquipment = equipment.filter(
    (item) => item.status === "Fuera de servicio" || item.status === "No disponible"
  ).length;
  const recentIncidents = [...openIncidents]
    .sort((a, b) => severityRank(b.severity) - severityRank(a.severity) || b.date.localeCompare(a.date))
    .slice(0, 4);
  const occupancyRecords = useOccupancyRecords();
  const todayOccupancy = latestRecord(recordsForDate(occupancyRecords, todayKey));
  const occupancyPeople = todayOccupancy ? totalPeople(todayOccupancy) : null;
  const occupancyPct =
    occupancyPeople !== null && settings.capacity > 0
      ? Math.min(100, Math.round((occupancyPeople / settings.capacity) * 100))
      : null;
  const audit = useAuditLog();
  const communityActivity = useCommunityActivity();
  const recentClients = [...clients]
    .sort((a, b) => joinedTime(b.joined) - joinedTime(a.joined))
    .slice(0, 4);

  const recentActivity = useMemo(() => {
    const auditEvents = audit.map((entry) => {
      const meta = activityMeta(entry.action);
      return {
        id: `audit-${entry.id}`,
        title: entry.detail,
        description: `${entry.action} · ${entry.entity}`,
        date: entry.at,
        icon: meta.icon,
        href: meta.href,
        tone: "neutral" as const,
      };
    });
    const communityEvents = communityActivity
      .filter((item) => item.visible)
      .map((item) => ({
        id: `community-${item.id}`,
        title: `${item.name} ${item.text}`,
        description: ACTIVITY_LABEL[item.type] ?? "Actividad de comunidad",
        date: item.createdAt,
        icon: Trophy,
        href: "/admin/community",
        tone: "info" as const,
      }));
    return [...auditEvents, ...communityEvents]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [audit, communityActivity]);

  const [selectedClass, setSelectedClass] = useState<GymClass | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [selectedReservation, setSelectedReservation] = useState<DashboardReservation | null>(null);

  const dateLabel = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: settings.timezone,
  }).format(now);

  const statCards = [
    { label: "Total clientes", value: String(clients.length), description: "Cuentas de cliente registradas", icon: <Users size={20} />, href: "/admin/clients" },
    { label: "Clases de hoy", value: String(todayClasses.length), description: "Sesiones programadas para hoy", icon: <CalendarDays size={20} />, href: "/admin/classes" },
    { label: "Reservas de hoy", value: String(reservationsToday), description: "Instalaciones y actividades deportivas", icon: <Ticket size={20} />, href: "/admin/bookings" },
    { label: "Empleados", value: String(activeEmployees.length), description: "Empleados activos", icon: <UserCog size={20} />, href: "/admin/employees" },
    { label: "Incidencias abiertas", value: String(openIncidents.length), description: "Pendientes de resolver", icon: <AlertTriangle size={20} />, href: "/admin/facilities" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Gym Dashboard</h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">Resumen operativo de STADIO</p>
        </div>
        <p className="text-xs font-semibold capitalize text-stadio-gray dark:text-white/50">{dateLabel}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {statCards.map((card) =>
          card.href ? (
            <button key={card.label} type="button" onClick={() => navigate(card.href!)} className="text-left transition-transform hover:-translate-y-0.5">
              <StatCard label={card.label} value={card.value} description={card.description} icon={card.icon} />
            </button>
          ) : (
            <StatCard key={card.label} label={card.label} value={card.value} description={card.description} icon={card.icon} />
          )
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="Clases de hoy"
            subtitle="Pulsa una clase para ver el detalle."
            action={<button type="button" onClick={() => navigate("/admin/classes")} className="text-xs font-semibold text-stadio-red hover:underline">Gestionar clases</button>}
          />
          <CardBody className="space-y-2">
            {todayClasses.length === 0 ? (
              <EmptyState title="Sin clases hoy" message="No hay clases programadas para el día de hoy." />
            ) : todayClasses.slice(0, 5).map((gymClass) => {
              const status = classStatus(gymClass, now);
              const badge = CLASS_STATUS[status];
              const pct = Math.min(100, Math.round((gymClass.booked / Math.max(1, gymClass.capacity)) * 100));
              return (
                <button
                  key={gymClass.id}
                  type="button"
                  onClick={() => setSelectedClass(gymClass)}
                  className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/50 dark:border-white/10"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{gymClass.name}</p>
                      <Badge variant={badge.variant} dot>{badge.label}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-stadio-gray">
                      {fmtDayShort(gymClass.date)} · {gymClass.time} · {gymClass.trainer} · {gymClass.room}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                        <div className={`h-full rounded-full ${pct >= 100 ? "bg-stadio-red" : "bg-stadio-green"}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-semibold text-stadio-gray">{gymClass.booked}/{gymClass.capacity}</span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-stadio-gray" />
                </button>
              );
            })}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Próximas reservas"
            subtitle="Reservas de instalaciones y actividades para las próximas horas."
            action={<button type="button" onClick={() => navigate("/admin/bookings")} className="text-xs font-semibold text-stadio-red hover:underline">Ver reservas</button>}
          />
          <CardBody className="space-y-2">
            {upcomingReservations.length === 0 ? (
              <EmptyState title="Sin reservas próximas" message="No hay reservas de instalaciones o actividades en las próximas horas." />
            ) : upcomingReservations.map((reservation) => (
              <button
                key={reservation.id}
                type="button"
                onClick={() => setSelectedReservation(reservation)}
                className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-stadio-red/50 dark:border-white/10"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                  {reservation.source === "facility" ? <Building2 size={16} /> : <Trophy size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{reservation.title}</p>
                    <Badge variant={reservation.source === "facility" ? "info" : "neutral"}>{reservation.typeLabel}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-stadio-gray">{reservation.clientName} · {formatDate(reservation.date)} · {reservation.start}–{reservation.end}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant={reservation.status === "Confirmada" ? "success" : "warning"}>{reservation.status}</Badge>
                  <ChevronRight size={16} className="text-stadio-gray" />
                </div>
              </button>
            ))}
            <p className="pt-1 text-[11px] text-stadio-gray dark:text-white/40">Las reservas de clases colectivas se gestionan en Clases.</p>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Ocupación actual" subtitle="Recuento manual disponible desde el módulo de Sala." action={<Users size={18} className="text-stadio-gray" />} />
          <CardBody className="space-y-4">
            <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-stadio-black dark:text-white">Ocupación actual</p>
                {todayOccupancy && <span className="text-[11px] text-stadio-gray">Último recuento manual · {todayOccupancy.time}</span>}
              </div>
              {occupancyPeople === null ? (
                <p className="mt-2 text-xs text-stadio-gray dark:text-white/50">No hay recuentos de ocupación manual para hoy. Registra un recuento desde el módulo de Sala para poder consultar la ocupación.</p>
              ) : (
                <div className="mt-3">
                  <div className="flex items-end justify-between gap-2">
                    <p className="text-2xl font-extrabold text-stadio-black dark:text-white">{occupancyPeople} <span className="text-sm font-semibold text-stadio-gray">/ {settings.capacity} personas</span></p>
                    <p className="text-sm font-bold text-stadio-red">{occupancyPct}%</p>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                    <div className="h-full rounded-full bg-stadio-red" style={{ width: `${occupancyPct ?? 0}%` }} />
                  </div>
                  <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">Dato procedente del último recuento manual registrado en Sala.</p>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Estado de instalaciones" subtitle="Equipamiento e incidencias" action={<button type="button" onClick={() => navigate("/admin/facilities")} className="text-xs font-semibold text-stadio-red hover:underline">Ver instalaciones</button>} />
          <CardBody className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <MiniStat label="Disponible" value={availableEquipment} tone="success" />
              <MiniStat label="En mantenimiento" value={maintenanceEquipment} tone="warning" />
              <MiniStat label="Fuera de servicio" value={outEquipment} tone="error" />
              <MiniStat label="Incidencias abiertas" value={openIncidents.length} tone="info" />
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stadio-gray">Incidencias recientes</p>
              {recentIncidents.length === 0 ? (
                <p className="text-sm text-stadio-gray dark:text-white/50">No hay incidencias abiertas.</p>
              ) : recentIncidents.map((incident) => (
                <button key={incident.id} type="button" onClick={() => setSelectedIncident(incident)} className="mb-1.5 flex w-full items-center gap-2 rounded-lg border border-gray-100 p-2.5 text-left dark:border-white/10">
                  <AlertTriangle size={15} className={incident.severity === "Crítica" || incident.severity === "Alta" ? "text-stadio-red" : "text-stadio-gray"} />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-stadio-black dark:text-white">{incident.title}</span>
                  <Badge variant={severityVariant(incident.severity)}>{incident.severity}</Badge>
                  <Badge variant={incident.status === "En proceso" ? "warning" : "error"}>{incident.status}</Badge>
                </button>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader title="Altas recientes" action={<button type="button" onClick={() => navigate("/admin/clients")} className="text-xs font-semibold text-stadio-red hover:underline">Ver todos</button>} />
          <CardBody className="space-y-2">
            {recentClients.map((client) => (
              <button key={client.id} type="button" onClick={() => navigate(`/admin/clients/${client.id}`)} className="flex w-full items-center gap-3 rounded-xl border border-gray-100 p-3 text-left dark:border-white/10">
                <Avatar initials={client.initials} color={client.color} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-stadio-black dark:text-white">{client.name}</p>
                  <p className="text-xs text-stadio-gray">Se unió el {client.joined}</p>
                </div>
                <Badge variant={client.status === "active" ? "success" : "neutral"}>{client.status === "active" ? "Activo" : "Inactivo"}</Badge>
                <Eye size={15} className="text-stadio-gray" />
              </button>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Actividad reciente" subtitle="Acontecimientos de los módulos de STADIO" action={<History size={18} className="text-stadio-gray" />} />
          <CardBody className="space-y-2">
            {recentActivity.length === 0 ? (
              <EmptyState title="Sin actividad reciente" message="Las acciones administrativas y de comunidad aparecerán aquí." />
            ) : recentActivity.map((item) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" onClick={() => navigate(item.href)} className="flex w-full items-start gap-3 rounded-xl border border-gray-100 p-3 text-left dark:border-white/10">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red"><Icon size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-stadio-black dark:text-white">{item.title}</span>
                    <span className="mt-0.5 block text-[11px] text-stadio-gray">{item.description} · {formatDateTime(item.date)}</span>
                  </span>
                  <ArrowRight size={14} className="mt-1 text-stadio-gray" />
                </button>
              );
            })}
          </CardBody>
        </Card>
      </div>

      <ClassDetailModal gymClass={selectedClass} onClose={() => setSelectedClass(null)} />

      <Modal open={selectedIncident !== null} onClose={() => setSelectedIncident(null)} title={selectedIncident?.title ?? "Incidencia"}>
        {selectedIncident && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant={severityVariant(selectedIncident.severity)}>{selectedIncident.severity}</Badge>
              <Badge variant={selectedIncident.status === "En proceso" ? "warning" : "error"}>{selectedIncident.status}</Badge>
            </div>
            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{selectedIncident.description}</p>
            <p className="text-xs text-stadio-gray">Recurso: {selectedIncident.location} · {selectedIncident.date}</p>
            <Button variant="secondary" className="w-full" onClick={() => navigate("/admin/facilities")}>Ver en Instalaciones</Button>
          </div>
        )}
      </Modal>

      <Modal open={selectedReservation !== null} onClose={() => setSelectedReservation(null)} title={selectedReservation?.title ?? "Reserva"}>
        {selectedReservation && (
          <div className="space-y-3">
            <Badge variant={selectedReservation.status === "Confirmada" ? "success" : "warning"}>{selectedReservation.status}</Badge>
            <div className="grid gap-2 text-xs text-stadio-gray dark:text-white/60">
              <p><span className="font-bold">Tipo:</span> {selectedReservation.typeLabel}</p>
              <p><span className="font-bold">Recurso:</span> {selectedReservation.resource}</p>
              <p><span className="font-bold">Cliente:</span> {selectedReservation.clientName}</p>
              <p><span className="font-bold">Fecha:</span> {formatDate(selectedReservation.date)} · {selectedReservation.start}–{selectedReservation.end}</p>
            </div>
            <Button variant="secondary" className="w-full" onClick={() => navigate(selectedReservation.href)}>Ver en {selectedReservation.source === "facility" ? "Reservas" : "Deportes"}</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: number; tone: "success" | "warning" | "error" | "info" }) {
  const variants = { success: "bg-stadio-green-bg text-stadio-green", warning: "bg-stadio-amber-bg text-amber-700", error: "bg-red-100 text-stadio-red", info: "bg-stadio-blue-bg text-stadio-blue" };
  return (
    <div className={`rounded-lg p-2.5 ${variants[tone]}`}>
      <p className="text-lg font-extrabold">{value}</p>
      <p className="text-[11px] font-semibold">{label}</p>
    </div>
  );
}
