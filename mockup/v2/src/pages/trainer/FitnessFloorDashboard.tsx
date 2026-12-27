import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Map,
  ShieldAlert,
  Users,
  Wrench,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { StatCard } from "../../components/StatCard";
import { findEmployeeById, getShiftForDate } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import {
  getFitnessFloorDashboard,
  type DashboardActivityType,
  type DashboardPriority,
  type DashboardPriorityLevel,
} from "../../features/facilities/fitnessDashboard";
import {
  useEquipmentState,
  useIncidentState,
} from "../../features/facilities/facilitiesStore";
import {
  FLOOR_ZONES,
  loadPlacements,
} from "../../features/facilities/floorPlanData";
import { useFacilityActivity } from "../../features/facilities/activityStore";
import { useOccupancyRecords } from "../../features/facilities/occupancyStore";
import { useRoles } from "../../features/settings/rolePermissions";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { toLocalDateKey } from "../../utils/date";

type BadgeVariant = "success" | "warning" | "error" | "info" | "neutral";

const PRIORITY_META: Record<
  DashboardPriorityLevel,
  { label: string; variant: BadgeVariant }
> = {
  high: { label: "Alta", variant: "error" },
  medium: { label: "Media", variant: "warning" },
  low: { label: "Baja", variant: "neutral" },
};

const ACTIVITY_META: Record<
  DashboardActivityType,
  { label: string; variant: BadgeVariant }
> = {
  incident: { label: "Incidencia", variant: "warning" },
  equipment: { label: "Equipamiento", variant: "neutral" },
  occupancy: { label: "Ocupación", variant: "info" },
  distribution: { label: "Plano", variant: "neutral" },
};

function greeting(date: Date): string {
  const hour = date.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 20) return "Buenas tardes";
  return "Buenas noches";
}

function formatRecordDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function equipmentStatusVariant(status: string): BadgeVariant {
  if (status === "Disponible") return "success";
  if (status === "Mantenimiento") return "warning";
  if (status === "Fuera de servicio") return "error";
  return "neutral";
}

function PriorityTypeIcon({
  category,
}: {
  category: DashboardPriority["category"];
}) {
  if (category === "safety") return <ShieldAlert size={15} />;
  if (category === "incident") return <AlertTriangle size={15} />;
  if (category === "occupancy") return <ClipboardList size={15} />;
  return <Wrench size={15} />;
}

function ActivityTypeIcon({ type }: { type: DashboardActivityType }) {
  if (type === "incident") return <AlertTriangle size={15} />;
  if (type === "equipment") return <Wrench size={15} />;
  if (type === "occupancy") return <ClipboardList size={15} />;
  return <Map size={15} />;
}

export function FitnessFloorDashboard() {
  const { role, trainerEmployeeId } = useAuth();
  const roleConfigs = useRoles();
  const canManage =
    roleConfigs.find((config) => config.id === role)?.permissions.includes("sala.gestionar") ??
    false;
  const trainer = findEmployeeById(trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID);

  const equipment = useEquipmentState();
  const incidents = useIncidentState();
  const occupancyRecords = useOccupancyRecords();
  const activityEvents = useFacilityActivity();
  const [placements] = useState(() => loadPlacements());

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const dashboard = useMemo(() => {
    const todayIso = toLocalDateKey(now);
    const shift = getShiftForDate(trainer, todayIso);
    return getFitnessFloorDashboard({
      equipment,
      incidents,
      occupancyRecords,
      activityEvents,
      placements,
      shift: shift ?? null,
      now,
    });
  }, [equipment, incidents, occupancyRecords, activityEvents, placements, trainer, now]);

  const dateLabel = now
    .toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    })
    .replace(/^./, (value) => value.toUpperCase());
  const firstName = trainer?.name.split(" ")[0] ?? "instructor";
  const lastOccupancy = dashboard.lastOccupancy;
  const lastOccupancyTotal = dashboard.lastOccupancyTotal;
  const maxRecorded = lastOccupancy
    ? Math.max(
        ...FLOOR_ZONES.map((zone) => {
          const value = lastOccupancy.zones[zone.id];
          return typeof value === "number" ? value : 0;
        }),
        0
      )
    : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${greeting(now)}, ${firstName}`}
        subtitle={`Resumen de tu sala · ${dateLabel}`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Personas en sala"
          value={lastOccupancyTotal === null ? "Sin datos" : String(lastOccupancyTotal)}
          description={
            lastOccupancy && lastOccupancyTotal !== null
              ? `Último recuento manual · ${formatRecordDate(lastOccupancy.date)} · ${
                  lastOccupancy.time
                }${
                  dashboard.registeredZones < dashboard.totalZones
                    ? ` · ${dashboard.registeredZones} de ${dashboard.totalZones} zonas`
                    : ""
                }`
              : lastOccupancy
                ? "El último control no contiene zonas registradas"
                : "Aún no hay recuentos manuales"
          }
          icon={<Users size={20} />}
          footer={<Badge variant="neutral">Manual · no es tiempo real</Badge>}
        />

        <StatCard
          label="Equipamiento disponible"
          value={String(dashboard.equipmentCounts.available)}
          description={`${dashboard.equipmentCounts.maintenance} en mantenimiento · ${dashboard.equipmentCounts.outOfService} fuera de servicio`}
          icon={<Wrench size={20} />}
          footer={
            <span className="text-[11px] text-stadio-gray dark:text-white/40">
              Inventario: {dashboard.equipmentCounts.total} equipos ·{" "}
              {dashboard.equipmentCounts.unavailable}{" "}
              {dashboard.equipmentCounts.unavailable === 1
                ? "no disponible"
                : "no disponibles"}
            </span>
          }
        />

        <StatCard
          label="Incidencias pendientes"
          value={String(dashboard.incidentCounts.pending)}
          description={`${dashboard.incidentCounts.open} ${
            dashboard.incidentCounts.open === 1 ? "abierta" : "abiertas"
          } · ${dashboard.incidentCounts.inProgress} en proceso`}
          icon={<AlertTriangle size={20} />}
          footer={
            <span className="text-[11px] text-stadio-gray dark:text-white/40">
              No incluye {dashboard.incidentCounts.resolved}{" "}
              {dashboard.incidentCounts.resolved === 1 ? "resuelta" : "resueltas"}
            </span>
          }
        />

        <StatCard
          label="Control de ocupación"
          value={
            lastOccupancy
              ? `${dashboard.registeredZones} de ${dashboard.totalZones} zonas`
              : "Sin datos"
          }
          description={
            lastOccupancy
              ? `Último control · ${lastOccupancy.time}`
              : "Registra el primer control manual"
          }
          icon={<ClipboardList size={20} />}
          footer={
            lastOccupancy ? (
              dashboard.missingZones.length > 0 ? (
                <Badge variant="warning">
                  {dashboard.missingZones.length}{" "}
                  {dashboard.missingZones.length === 1
                    ? "zona sin registrar"
                    : "zonas sin registrar"}
                </Badge>
              ) : (
                <Badge variant="success">Control completo</Badge>
              )
            ) : (
              <Badge variant="neutral">Manual</Badge>
            )
          }
        />
      </div>

      <Card>
        <CardHeader
          title="PRIORIDADES DE HOY"
          subtitle="Situaciones que requieren atención"
          action={
            <Badge variant={dashboard.priorities.length > 0 ? "warning" : "success"}>
              {dashboard.priorities.length > 0
                ? `${dashboard.priorities.length} ${
                    dashboard.priorities.length === 1 ? "pendiente" : "pendientes"
                  }`
                : "Al día"}
            </Badge>
          }
        />
        <CardBody>
          {dashboard.priorities.length === 0 ? (
            <div className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50/60 p-4 dark:border-green-900/40 dark:bg-green-950/20">
              <CheckCircle2 className="mt-0.5 shrink-0 text-stadio-green" size={20} />
              <div>
                <p className="text-sm font-bold text-stadio-black dark:text-white">
                  No tienes tareas pendientes
                </p>
                <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                  La sala no presenta incidencias ni controles incompletos con los datos
                  disponibles.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {dashboard.priorities.slice(0, 5).map((priority) => (
                <PriorityRow key={priority.id} priority={priority} />
              ))}
              {dashboard.priorities.length > 5 && (
                <Link
                  to="/trainer/floor"
                  className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
                >
                  Ver todas las prioridades en Sala <ChevronRight size={13} />
                </Link>
              )}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="OCUPACIÓN DE LA SALA"
            subtitle={
              lastOccupancy
                ? `Último control · ${formatRecordDate(lastOccupancy.date)} · ${
                    lastOccupancy.time
                  }`
                : "Sin controles registrados"
            }
            action={
              <Link
                to="/trainer/floor#control-ocupacion"
                className="text-xs font-bold text-stadio-red hover:underline"
              >
                Ver histórico
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {!lastOccupancy ? (
              <>
                <EmptyState
                  title="Sin controles de ocupación"
                  message="Registra el primer recuento manual para consultar la distribución por zonas."
                />
                <div className="flex flex-wrap justify-center gap-2">
                  {canManage && (
                    <Link to="/trainer/floor?newOccupancy=1#control-ocupacion">
                      <Button size="sm">Registrar control de ocupación</Button>
                    </Link>
                  )}
                  <Link to="/trainer/floor#plano-sala">
                    <Button variant="secondary" size="sm">
                      <Map size={14} /> Consultar plano
                    </Button>
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <SummaryMetric
                    label="Total registrado"
                    value={
                      lastOccupancyTotal === null
                        ? "Sin datos"
                        : `${lastOccupancyTotal} personas`
                    }
                  />
                  <SummaryMetric
                    label="Zonas registradas"
                    value={`${dashboard.registeredZones} de ${dashboard.totalZones}`}
                  />
                </div>

                {dashboard.missingZones.length > 0 && (
                  <p className="rounded-lg border border-amber-100 bg-amber-50/60 px-3 py-2 text-[11px] text-stadio-gray-dark dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-white/60">
                    Control incompleto: faltan {dashboard.missingZones.length}{" "}
                    {dashboard.missingZones.length === 1 ? "zona" : "zonas"} por registrar.
                  </p>
                )}

                <div className="space-y-2">
                  {FLOOR_ZONES.map((zone) => {
                    const value = lastOccupancy.zones[zone.id];
                    const hasValue = typeof value === "number";
                    const width =
                      hasValue && maxRecorded > 0
                        ? Math.max(2, Math.round((value / maxRecorded) * 100))
                        : 0;
                    return (
                      <div key={zone.id}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-stadio-black dark:text-white">
                            {zone.name}
                          </span>
                          <span
                            className={
                              hasValue
                                ? "font-bold text-stadio-black dark:text-white"
                                : "text-stadio-gray dark:text-white/40"
                            }
                          >
                            {hasValue ? `${value} personas` : "Sin datos"}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                          {hasValue && (
                            <div
                              className="h-full rounded-full bg-stadio-red"
                              style={{ width: `${width}%` }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  {canManage && (
                    <Link to="/trainer/floor?newOccupancy=1#control-ocupacion">
                      <Button size="sm">Registrar control de ocupación</Button>
                    </Link>
                  )}
                  <Link to="/trainer/floor#plano-sala">
                    <Button variant="secondary" size="sm">
                      <Map size={14} /> Consultar plano
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="EQUIPAMIENTO QUE REQUIERE ATENCIÓN"
            subtitle="Solo equipos con seguimiento"
            action={
              <Link
                to="/trainer/floor#plano-sala"
                className="text-xs font-bold text-stadio-red hover:underline"
              >
                Ver equipamiento
              </Link>
            }
          />
          <CardBody className="space-y-2">
            {dashboard.attentionEquipment.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl border border-green-100 bg-green-50/60 p-4 dark:border-green-900/40 dark:bg-green-950/20">
                <CheckCircle2 className="mt-0.5 shrink-0 text-stadio-green" size={20} />
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">
                    Sin equipos pendientes
                  </p>
                  <p className="mt-1 text-xs text-stadio-gray dark:text-white/50">
                    Todo el equipamiento está disponible y sin incidencias abiertas.
                  </p>
                </div>
              </div>
            ) : (
              dashboard.attentionEquipment.slice(0, 5).map((item) => (
                <div
                  key={item.equipment.id}
                  className="rounded-xl border border-gray-100 p-3 dark:border-white/10"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-stadio-black dark:text-white">
                        {item.equipment.name}
                      </p>
                      <p className="text-xs text-stadio-gray">{item.zone}</p>
                    </div>
                    <Badge variant={equipmentStatusVariant(item.status)}>
                      {item.status}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-xs text-stadio-gray-dark dark:text-white/60">
                    {item.reason}
                  </p>
                </div>
              ))
            )}
            {dashboard.attentionEquipment.length > 5 && (
              <Link
                to="/trainer/floor#plano-sala"
                className="inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
              >
                Ver todo el equipamiento <ChevronRight size={13} />
              </Link>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="ACTIVIDAD RECIENTE"
          subtitle="Últimos movimientos registrados en la sala"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/trainer/floor#incidencias"
                className="text-xs font-bold text-stadio-red hover:underline"
              >
                Incidencias
              </Link>
              <Link
                to="/trainer/floor#control-ocupacion"
                className="text-xs font-bold text-stadio-red hover:underline"
              >
                Ocupación
              </Link>
            </div>
          }
        />
        <CardBody className="space-y-2">
          {dashboard.activity.length === 0 ? (
            <EmptyState
              title="Sin actividad reciente"
              message="Los cambios de equipamiento, incidencias y controles de ocupación aparecerán aquí."
            />
          ) : (
            dashboard.activity.map((item) => {
              const meta = ACTIVITY_META[item.type];
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="block rounded-xl border border-gray-100 p-3 transition-colors hover:border-stadio-red/30 dark:border-white/10"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-stadio-gray-light text-stadio-gray-dark dark:bg-white/10 dark:text-white/70">
                        <ActivityTypeIcon type={item.type} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {item.title}
                        </p>
                        <p className="text-xs text-stadio-gray-dark dark:text-white/60">
                          {item.description}
                        </p>
                        <p className="mt-1 text-[11px] text-stadio-gray dark:text-white/40">
                          {item.dateLabel}
                          {item.timeLabel
                            ? ` · ${item.timeLabel}`
                            : " · hora no registrada"}
                          {item.responsible ? ` · ${item.responsible}` : ""}
                        </p>
                      </div>
                    </div>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                  </div>
                </Link>
              );
            })
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function PriorityRow({ priority }: { priority: DashboardPriority }) {
  const meta = PRIORITY_META[priority.level];
  const tone =
    priority.level === "high"
      ? "border-red-100 bg-red-50/60 dark:border-red-900/40 dark:bg-red-950/20"
      : priority.level === "medium"
        ? "border-amber-100 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20"
        : "border-gray-100 bg-white dark:border-white/10 dark:bg-white/5";

  return (
    <div className={`rounded-xl border p-3 ${tone}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/70 text-stadio-gray-dark dark:bg-white/10 dark:text-white/70">
            <PriorityTypeIcon category={priority.category} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-stadio-black dark:text-white">
              {priority.title}
            </p>
            <p className="mt-0.5 text-xs text-stadio-gray-dark dark:text-white/60">
              {priority.description}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-stadio-gray dark:text-white/50">
              <span className="font-semibold">Motivo:</span> {priority.reason}
            </p>
          </div>
        </div>
        <Badge variant={meta.variant}>{meta.label}</Badge>
      </div>
      <Link
        to={priority.action.to}
        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-stadio-red hover:underline"
      >
        {priority.action.label} <ChevronRight size={13} />
      </Link>
    </div>
  );
}

function SummaryMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-stadio-gray-light p-2.5 dark:bg-white/5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-extrabold text-stadio-black dark:text-white">
        {value}
      </p>
    </div>
  );
}
