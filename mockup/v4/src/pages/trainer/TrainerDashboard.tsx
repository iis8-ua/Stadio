import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, CalendarPlus, ClipboardList, Users } from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { ProfileAvatar } from "../../components/ProfileAvatar";
import { StatCard } from "../../components/StatCard";
import { findEmployeeById } from "../../data/employees";
import { getScheduleForClient } from "../../features/routines/routineAssignments";
import { getAssignedTrainerId } from "../../features/trainer/personalTrainer";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
import { useClients } from "../../features/clients/clientsStore";
import { useMemberships } from "../../features/membership/membershipStore";
import { usePersonalTrainingSessions } from "../../features/personalTraining/personalTrainingBooking";
import { formatDateShort } from "../../utils/date";
import { FitnessFloorDashboard } from "./FitnessFloorDashboard";
import { SportsMonitorDashboard } from "./SportsMonitorDashboard";
import { ClassInstructorDashboard } from "./ClassInstructorDashboard";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function mondayOf(d: Date): Date {
  const day = (d.getDay() + 6) % 7;
  const out = new Date(d);
  out.setDate(d.getDate() - day);
  out.setHours(12, 0, 0, 0);
  return out;
}

function addDays(d: Date, n: number): Date {
  const out = new Date(d);
  out.setDate(d.getDate() + n);
  return out;
}

export function TrainerDashboard() {
  const { trainerProfile } = useAuth();

  if (trainerProfile === "fitness_instructor") return <FitnessFloorDashboard />;
  if (trainerProfile === "sports_monitor") return <SportsMonitorDashboard />;
  if (trainerProfile === "class_instructor") return <ClassInstructorDashboard />;

  return <PersonalTrainerDashboard />;
}

function PersonalTrainerDashboard() {
  const { trainerEmployeeId } = useAuth();
  const currentTrainerId = trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainer = findEmployeeById(currentTrainerId);
  const clients = useClients();
  const memberships = useMemberships();
  const sessions = usePersonalTrainingSessions();
  const [now] = useState(() => Date.now());
  const myClients = clients.filter(
    (c) =>
      getAssignedTrainerId(c.id) === currentTrainerId &&
      (memberships[c.id] ?? []).includes("pt")
  );
  const upcomingSessions = sessions
    .filter(
      (session) =>
        session.trainerId === currentTrainerId &&
        (session.status ?? "confirmed") !== "rejected" &&
        new Date(`${session.date}T${session.start}:00`).getTime() >= now
    )
    .sort((a, b) =>
      `${a.date}T${a.start}`.localeCompare(`${b.date}T${b.start}`)
    );
  const pendingSessionCount = upcomingSessions.filter(
    (session) => (session.status ?? "confirmed") === "pending"
  ).length;
  const nextSessions = upcomingSessions.slice(0, 4);

  const weekStart = mondayOf(new Date());
  const weekSet = new Set(Array.from({ length: 7 }, (_, i) => toIso(addDays(weekStart, i))));
  const pendingRoutines = myClients
    .map((c) => {
      const assigned = getScheduleForClient(c.id).filter((a) => weekSet.has(a.date)).length;
      const required = parseInt(c.frequency, 10) || 0;
      return { client: c, assigned, required, missing: Math.max(0, required - assigned) };
    })
    .filter((p) => p.missing > 0);
  const pendingCount = pendingRoutines.reduce((a, p) => a + p.missing, 0);

  const recentClients = myClients.slice(0, 3);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
          Buenos días, {trainer?.name.split(" ")[0] ?? "entrenador"} ☀️
        </h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Resumen del día para tus clientes
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Clientes"
          value={String(myClients.length)}
          description="Clientes con seguimiento contratado"
          icon={<Users size={20} />}
        />
        <StatCard
          label="Rutinas pendientes"
          value={String(pendingCount)}
          description="Sesiones por asignar esta semana"
          icon={<ClipboardList size={20} />}
        />
        <StatCard
          label="Próximas sesiones"
          value={String(upcomingSessions.length)}
          description={
            pendingSessionCount > 0
              ? `${pendingSessionCount} ${pendingSessionCount === 1 ? "pendiente" : "pendientes"} de confirmar`
              : "Entrenamientos y check-ups reservados"
          }
          icon={<CalendarClock size={20} />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="CLIENTES RECIENTES"
            action={
              <Link to="/trainer/clients" className="text-xs font-bold text-stadio-red">
                Ver todos
              </Link>
            }
          />
          <CardBody className="space-y-3">
            {recentClients.map((c) => (
              <Link
                key={c.id}
                to={`/trainer/clients/${c.id}`}
                className="block rounded-xl border border-gray-100 p-3 transition-colors hover:border-stadio-red/30 dark:border-white/10"
              >
                <div className="flex items-center gap-3">
                  <ProfileAvatar kind="client" id={c.id} initials={c.initials} size="sm" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-stadio-black dark:text-white">{c.name}</p>
                    <p className="text-xs text-stadio-gray dark:text-white/50">
                      {c.goal} · {c.lastWorkout}
                    </p>
                  </div>
                  <Badge variant="success">Progreso {c.progress}%</Badge>
                </div>
              </Link>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="RUTINAS PENDIENTES"
            subtitle="Sesiones por asignar esta semana"
            action={<CalendarPlus size={18} className="text-stadio-gray" />}
          />
          <CardBody className="space-y-3">
            {pendingRoutines.length === 0 ? (
              <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
                No hay rutinas pendientes esta semana.
              </p>
            ) : (
              pendingRoutines.map((p) => (
                <div
                  key={p.client.id}
                  className="flex items-center justify-between rounded-xl border border-gray-100 p-3 dark:border-white/10"
                >
                  <div className="flex items-center gap-3">
                    <ProfileAvatar kind="client" id={p.client.id} initials={p.client.initials} size="sm" />
                    <div>
                      <p className="text-sm font-bold text-stadio-black dark:text-white">
                        {p.client.name}
                      </p>
                      <p className="text-xs text-stadio-gray dark:text-white/50">
                        Faltan {p.missing} {p.missing === 1 ? "sesión" : "sesiones"} por asignar (
                        {p.assigned}/{p.required})
                      </p>
                    </div>
                  </div>
                  <Link to={`/trainer/clients/${p.client.id}`}>
                    <Button size="sm">Asignar</Button>
                  </Link>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="PRÓXIMAS SESIONES"
          subtitle="Solicitudes pendientes y sesiones confirmadas"
          action={
            <Link to="/trainer/sessions" className="text-xs font-bold text-stadio-red">
              Ver todas
            </Link>
          }
        />
        <CardBody className="space-y-2">
          {nextSessions.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-center text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              No tienes próximas sesiones reservadas.
            </p>
          ) : (
            nextSessions.map((session) => {
              const sessionClient = clients.find((item) => item.id === session.clientId);
              const status = session.status ?? "confirmed";
              return (
                <Link
                  key={session.id}
                  to={`/trainer/members/${session.clientId}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 transition-colors hover:border-stadio-red/40 dark:border-white/10"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ProfileAvatar
                      kind="client"
                      id={sessionClient?.id}
                      initials={sessionClient?.initials ?? "?"}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-stadio-black dark:text-white">
                        {sessionClient?.name ?? "Cliente"}
                      </p>
                      <p className="truncate text-xs text-stadio-gray dark:text-white/50">
                        {session.serviceType === "checkup"
                          ? "Check-up"
                          : "Entrenamiento personal"}{" "}
                        · {formatDateShort(session.date)} · {session.start}–{session.end} ·{" "}
                        {session.durationMinutes} min
                      </p>
                    </div>
                  </div>
                  <Badge variant={status === "pending" ? "warning" : "success"} dot>
                    {status === "pending" ? "Pendiente" : "Confirmada"}
                  </Badge>
                </Link>
              );
            })
          )}
        </CardBody>
      </Card>
    </div>
  );
}
