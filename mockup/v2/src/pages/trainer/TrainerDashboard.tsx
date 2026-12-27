import { Link } from "react-router-dom";
import { CalendarPlus, ClipboardList, Users } from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { Button } from "../../components/Button";
import { Badge } from "../../components/Badge";
import { Avatar } from "../../components/Avatar";
import { StatCard } from "../../components/StatCard";
import { clients } from "../../data/users";
import { findEmployeeById } from "../../data/employees";
import { getScheduleForClient } from "../../features/routines/routineAssignments";
import { getAssignedTrainerId } from "../../features/trainer/personalTrainer";
import { useAuth } from "../../features/auth/authContext";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../../features/trainer/trainerProfiles";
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
  const myClients = clients.filter((c) => getAssignedTrainerId(c.id) === currentTrainerId);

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

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Clientes asignados"
          value={String(myClients.length)}
          description="Clientes activos asignados"
          icon={<Users size={20} />}
        />
        <StatCard
          label="Rutinas pendientes"
          value={String(pendingCount)}
          description="Sesiones por asignar esta semana"
          icon={<ClipboardList size={20} />}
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
                  <Avatar initials={c.initials} color={c.color} size="sm" />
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
                    <Avatar initials={p.client.initials} color={p.client.color} size="sm" />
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
    </div>
  );
}
