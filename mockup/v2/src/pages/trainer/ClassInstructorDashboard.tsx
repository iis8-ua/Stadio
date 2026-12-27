import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  Clock,
  MapPin,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { StatCard } from "../../components/StatCard";
import { EmptyState } from "../../components/EmptyState";
import { ClassAttendeesModal } from "../../components/ClassAttendeesModal";
import { findEmployeeById } from "../../data/employees";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import {
  getTrainerDashboardData,
  type DashboardSession,
  type SessionStatus,
} from "../../features/trainer/trainerDashboardStats";

const tooltipStyle = {
  backgroundColor: "#fff",
  border: "1px solid #e5e5e5",
  borderRadius: 12,
  fontSize: 12,
  fontWeight: 600,
  color: "#111",
};

const axisTick = { fontSize: 11, fill: "#8a8a8a" };

const STATUS_META: Record<
  SessionStatus,
  { label: string; variant: "info" | "warning" | "success" | "error" | "neutral" }
> = {
  upcoming: { label: "Próxima", variant: "info" },
  in_progress: { label: "En curso", variant: "warning" },
  finished: { label: "Finalizada", variant: "neutral" },
  cancelled: { label: "Cancelada", variant: "error" },
};

function occupancyColor(pct: number): string {
  if (pct >= 85) return "bg-stadio-red";
  if (pct >= 60) return "bg-stadio-amber";
  return "bg-stadio-green";
}

export function ClassInstructorDashboard() {
  const { trainerEmployeeId } = useAuth();
  const navigate = useNavigate();
  const trainer = findEmployeeById(trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID);
  const data = useMemo(() => getTrainerDashboardData(trainer), [trainer]);
  const [attendeeClass, setAttendeeClass] = useState<DashboardSession | null>(null);
  const [attendanceMode, setAttendanceMode] = useState<"weekly" | "daily">("weekly");

  const attendanceSeries =
    attendanceMode === "weekly" ? data.weeklySeries : data.dailySeries;
  const hasAttendanceData = data.referenceSessionCount > 0 || data.previousSessionCount > 0;
  const todayLabel = new Date().toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const todayLabelCap = todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1);

  const changeTone =
    data.attendanceChange === null || data.attendanceChange === 0
      ? "neutral"
      : data.attendanceChange > 0
        ? "positive"
        : "negative";

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
            Buenos días, {trainer?.name.split(" ")[0] ?? "instructor"} ☀️
          </h1>
          <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
            Resumen del día de tus clases colectivas
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Clases hoy"
          value={String(data.todayCount)}
          description={
            data.todayCount === 0
              ? "Sin sesiones programadas para hoy"
              : "Sesiones programadas para hoy"
          }
          icon={<CalendarDays size={20} />}
        />
        <StatCard
          label="Asistencias del mes"
          value={String(data.currentAttendance)}
          change={data.attendanceChange ?? undefined}
          changeLabel="vs periodo equivalente"
          description={
            data.attendanceChange === null
              ? `${data.referenceHint} · sin datos del periodo anterior`
              : data.referenceHint
          }
          icon={<Users size={20} />}
        />
        <StatCard
          label="Ocupación media"
          value={data.occupancyPct === null ? "—" : `${data.occupancyPct}%`}
          description={
            data.occupancyPct === null
              ? "Sin datos de aforo en el periodo"
              : `${data.referenceHint} · sesiones impartidas`
          }
          icon={<TrendingUp size={20} />}
        />
      </div>

      <Card>
        <CardHeader
          title="CLASES DE HOY"
          subtitle={todayLabelCap}
          action={
            <Link to="/trainer/classes" className="text-xs font-bold text-stadio-red hover:underline">
              Ver todas
            </Link>
          }
        />
        <CardBody>
          {data.todayClasses.length === 0 ? (
            <div>
              <EmptyState
                title="No tienes clases hoy"
                message="Consulta tus próximas sesiones o revisa tu horario."
              />
              <div className="mt-2 flex justify-center">
                <Link to="/trainer/classes">
                  <Button variant="secondary" size="sm">VER MIS CLASES</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {data.todayClasses.map((session) => (
                <TodayClassCard
                  key={session.id}
                  session={session}
                  onOpen={() => navigate(`/trainer/classes/${session.id}`)}
                  onAttendees={setAttendeeClass}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="EVOLUCIÓN DE ASISTENCIA"
          subtitle={data.referenceHint}
          action={
            <div className="inline-flex rounded-lg border border-gray-200 p-0.5 dark:border-white/15">
              {(["weekly", "daily"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setAttendanceMode(mode)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    attendanceMode === mode
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {mode === "weekly" ? "Semanal" : "Diario"}
                </button>
              ))}
            </div>
          }
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <SummaryStat
              label="Periodo mostrado"
              value={String(data.currentAttendance)}
              hint={data.referenceMonthLabel}
            />
            <SummaryStat
              label="Periodo anterior"
              value={String(data.previousAttendance)}
              hint={data.previousMonthLabel}
            />
            <SummaryStat
              label="Variación"
              value={
                data.attendanceChange === null
                  ? "—"
                  : `${data.attendanceChange > 0 ? "+" : ""}${data.attendanceChange}%`
              }
              hint={
                data.attendanceChange === null
                  ? "Sin datos comparables"
                  : "Respecto al periodo anterior"
              }
              tone={changeTone}
            />
          </div>

          {!hasAttendanceData ? (
            <EmptyState
              title="Sin datos de asistencia"
              message="No hay sesiones impartidas en el periodo seleccionado."
            />
          ) : attendanceSeries.length < 2 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              Aún no hay suficientes datos para dibujar la evolución.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={attendanceSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={16}
                />
                <YAxis
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                  allowDecimals={false}
                />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="current"
                  name="Periodo actual"
                  stroke="#d71920"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="previous"
                  name="Periodo anterior"
                  stroke="#8a8a8a"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}

          <p className="text-[11px] text-stadio-gray dark:text-white/40">
            {data.referenceIsCurrentMonth
              ? "El mes actual se compara con los mismos días transcurridos del mes anterior."
              : "Se muestra el último periodo con datos y su periodo anterior completo."}
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="OCUPACIÓN DE MIS CLASES"
          subtitle={data.referenceHint}
          action={<BarChart3 size={18} className="text-stadio-gray" />}
        />
        <CardBody>
          {data.classOccupancy.length === 0 ? (
            <EmptyState
              title="Sin datos de ocupación"
              message="No hay sesiones impartidas con aforo registrado en el periodo."
            />
          ) : (
            <div className="space-y-4">
              {data.classOccupancy.map((item, index) => (
                <div key={item.name}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-stadio-red/10 text-[11px] font-extrabold text-stadio-red">
                        {index + 1}
                      </span>
                      <p className="text-sm font-bold text-stadio-black dark:text-white">
                        {item.name}
                      </p>
                    </div>
                    <Badge
                      variant={
                        item.occupancy >= 85
                          ? "error"
                          : item.occupancy >= 60
                            ? "warning"
                            : "success"
                      }
                    >
                      {item.occupancy}%
                    </Badge>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
                    <div
                      className={`h-full rounded-full ${occupancyColor(item.occupancy)}`}
                      style={{ width: `${item.occupancy}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-stadio-gray">
                    {item.sessions} {item.sessions === 1 ? "sesión" : "sesiones"} ·{" "}
                    {item.attendance} asistencias
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <ClassAttendeesModal
        gymClass={attendeeClass}
        onClose={() => setAttendeeClass(null)}
      />
    </div>
  );
}

function TodayClassCard({
  session,
  onOpen,
  onAttendees,
}: {
  session: DashboardSession;
  onOpen: () => void;
  onAttendees: (session: DashboardSession) => void;
}) {
  const pct =
    session.capacity > 0 ? Math.min(100, Math.round((session.booked / session.capacity) * 100)) : 0;
  const meta = STATUS_META[session.status];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      className="cursor-pointer rounded-xl border border-gray-100 p-3 transition-colors hover:border-stadio-red/40 dark:border-white/10"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-16 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-sm font-extrabold text-stadio-red">
            {session.time}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-stadio-black dark:text-white">{session.name}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stadio-gray">
              <span className="inline-flex items-center gap-1">
                <Clock size={12} /> {session.time}–{session.endTime}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={12} /> {session.room}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Badge variant={meta.variant} dot>{meta.label}</Badge>
          <Badge variant={session.booked >= session.capacity ? "error" : "success"}>
            {session.booked}/{session.capacity} · {pct}%
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={(event) => {
              event.stopPropagation();
              onAttendees(session);
            }}
          >
            <Users size={14} /> ASISTENTES
          </Button>
        </div>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
        <div
          className={`h-full rounded-full ${occupancyColor(pct)}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function SummaryStat({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "positive" | "negative" | "neutral";
}) {
  const color =
    tone === "positive"
      ? "text-stadio-green"
      : tone === "negative"
        ? "text-stadio-red"
        : "text-stadio-black dark:text-white";

  return (
    <div className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <p className="text-[10px] font-bold uppercase tracking-wider text-stadio-gray">{label}</p>
      <p className={`mt-1 text-xl font-extrabold ${color}`}>{value}</p>
      <p className="text-xs text-stadio-gray">{hint}</p>
    </div>
  );
}
