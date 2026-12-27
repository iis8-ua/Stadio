import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, Flame, Heart, Medal, Target, Trophy, Users, Zap } from "lucide-react";
import { Card, CardHeader, CardBody } from "../../components/Card";
import { StatCard } from "../../components/StatCard";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { CommunityAvatar } from "../../components/CommunityAvatar";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import { useToast } from "../../hooks/useToast";
import {
  DIFFICULTY_LABEL,
  challengePoints,
  challengeStatus,
  type Challenge,
  type ChallengeStatus,
} from "../../features/community/communityData";
import {
  CURRENT_USER_ID,
  achievementUnlockedBy,
  isChallengePublished,
  joinCommunityChallenge,
  useCommunityAchievements,
  useCommunityActivity,
  useCommunityChallenges,
  useCommunityRanking,
  useCommunitySettings,
} from "../../features/community/communityStore";

type ChallengeFilter = "all" | "mine" | "available";
type RankingPeriod = "week" | "month";

const STREAK_DAYS = 12;

const STATUS_LABEL: Record<ChallengeStatus, { label: string; variant: "success" | "info" | "neutral" }> = {
  completed: { label: "Completado", variant: "success" },
  active: { label: "En curso", variant: "info" },
  available: { label: "Disponible", variant: "neutral" },
};

function ChallengeCard({
  challenge,
  onJoin,
  onViewProgress,
}: {
  challenge: Challenge;
  onJoin: (id: string) => void;
  onViewProgress: (challenge: Challenge) => void;
}) {
  const status = challengeStatus(challenge);
  const Icon = challenge.icon;
  const pct = Math.min(100, Math.round((challenge.progress / challenge.goal) * 100));
  const badge = STATUS_LABEL[status];
  const featured = Boolean((challenge as Challenge & { featured?: boolean }).featured);

  return (
    <Card>
      {challenge.image && <img src={challenge.image} alt="" className="h-32 w-full object-cover" />}
      <CardBody className="space-y-3">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
            <Icon size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-stadio-black dark:text-white">{challenge.name}</p>
                {featured && <Badge variant="error">Destacado</Badge>}
              </div>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">{challenge.description}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stadio-gray dark:text-white/50">
          <span className="inline-flex items-center gap-1.5">
            <Zap size={13} /> {DIFFICULTY_LABEL[challenge.difficulty]} · {challengePoints(challenge)} pts
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={13} /> {challenge.deadline}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users size={13} /> {challenge.participants} participantes
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
            <span>
              {challenge.progress} de {challenge.goal}
              {challenge.unit ? ` ${challenge.unit}` : ""}
            </span>
            <span>{pct}%</span>
          </div>
          <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
            <div className="h-full rounded-full bg-stadio-red" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {status === "available" ? (
          <Button className="w-full" onClick={() => onJoin(challenge.id)}>
            PARTICIPAR
          </Button>
        ) : status === "active" ? (
          <Button variant="secondary" className="w-full" onClick={() => onViewProgress(challenge)}>
            VER PROGRESO
          </Button>
        ) : (
          <Button variant="secondary" className="w-full" disabled>
            COMPLETADO
          </Button>
        )}
      </CardBody>
    </Card>
  );
}

function ChallengeProgress({ challenge }: { challenge: Challenge }) {
  const Icon = challenge.icon;
  const fullDescription = (challenge as Challenge & { fullDescription?: string }).fullDescription ?? challenge.description;
  const status = challengeStatus(challenge);
  const pct = Math.min(100, Math.round((challenge.progress / challenge.goal) * 100));
  const remaining = Math.max(0, challenge.goal - challenge.progress);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-stadio-red/10 text-stadio-red">
          <Icon size={20} />
        </span>
        <div>
          <Badge variant={STATUS_LABEL[status].variant}>{STATUS_LABEL[status].label}</Badge>
          <p className="mt-1.5 text-sm text-stadio-gray-dark dark:text-white/70">{fullDescription}</p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-sm font-semibold text-stadio-gray-dark dark:text-white/70">
          <span>
            {challenge.progress} de {challenge.goal}
            {challenge.unit ? ` ${challenge.unit}` : ""}
          </span>
          <span>{pct}%</span>
        </div>
        <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-stadio-gray-light dark:bg-white/10">
          <div className="h-full rounded-full bg-stadio-red" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
          <p className="text-xs text-stadio-gray">Fecha límite</p>
          <p className="mt-0.5 text-sm font-bold text-stadio-black dark:text-white">{challenge.deadline}</p>
        </div>
        <div className="rounded-xl bg-stadio-gray-light p-3 dark:bg-white/5">
          <p className="text-xs text-stadio-gray">Participantes</p>
          <p className="mt-0.5 text-sm font-bold text-stadio-black dark:text-white">{challenge.participants}</p>
        </div>
      </div>

      <p className="text-xs text-stadio-gray dark:text-white/50">
        {remaining > 0
          ? `Te quedan ${remaining}${challenge.unit ? ` ${challenge.unit}` : ""} para completar el reto.`
          : "¡Reto completado! Buen trabajo."}
      </p>
    </div>
  );
}

export function ClientCommunity() {
  const { notify } = useToast();
  const navigate = useNavigate();
  const challenges = useCommunityChallenges();
  const achievements = useCommunityAchievements();
  const activity = useCommunityActivity();
  const settings = useCommunitySettings();
  const [filter, setFilter] = useState<ChallengeFilter>("all");
  const [period, setPeriod] = useState<RankingPeriod>("week");
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [progressChallenge, setProgressChallenge] = useState<Challenge | null>(null);
  const ranking = useCommunityRanking(period);

  const joinChallenge = (id: string) => {
    const challenge = challenges.find((c) => c.id === id);
    const result = joinCommunityChallenge(id);
    notify(
      result.ok
        ? challenge ? `¡Te has unido al reto "${challenge.name}"!` : "¡Te has unido al reto!"
        : result.error ?? "No se pudo unir al reto",
      result.ok ? "success" : "error"
    );
  };

  const toggleLike = (id: string) => setLikes((l) => ({ ...l, [id]: !l[id] }));

  const publishedChallenges = challenges
    .filter((challenge) => isChallengePublished(challenge))
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  const activeCount = publishedChallenges.filter((c) => challengeStatus(c) === "active").length;
  const completedCount = publishedChallenges.filter((c) => challengeStatus(c) === "completed").length;
  const unlockedCount = achievements.filter(
    (achievement) => achievement.active && achievementUnlockedBy(achievement.id).includes(CURRENT_USER_ID)
  ).length;

  const filteredChallenges = publishedChallenges.filter((c) => {
    const status = challengeStatus(c);
    if (filter === "mine") return c.joined;
    if (filter === "available") return status === "available";
    return true;
  });
  const visibleActivity = activity
    .filter((item) => item.visible)
    .slice(0, settings.maxActivities);

  const filterOptions: { id: ChallengeFilter; label: string }[] = [
    { id: "all", label: "Todos" },
    { id: "mine", label: "Mis retos" },
    { id: "available", label: "Disponibles" },
  ];

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="flex items-center gap-4 bg-gradient-to-br from-stadio-black to-gray-800 p-5 dark:from-red-900/60 dark:to-stadio-black">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 text-white">
            <Trophy size={24} />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Comunidad</h1>
            <p className="mt-1 text-sm text-white/60">
              Supera tus límites, comparte tus logros y entrena con motivación
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Retos activos" value={String(activeCount)} icon={<Target size={20} />} />
        <StatCard label="Retos completados" value={String(completedCount)} icon={<Trophy size={20} />} />
        <StatCard label="Logros conseguidos" value={String(unlockedCount)} icon={<Medal size={20} />} />
        <StatCard label="Días seguidos" value={String(STREAK_DAYS)} icon={<Flame size={20} />} />
      </div>

      <Card>
        <CardHeader
          title="RETOS DESTACADOS"
          action={
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {filterOptions.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    filter === f.id
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        />
        <CardBody>
          {filteredChallenges.length === 0 ? (
            <EmptyState title="Sin retos en esta vista" message="Prueba otro filtro o únete a un reto disponible." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredChallenges.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  onJoin={joinChallenge}
                  onViewProgress={setProgressChallenge}
                />
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {settings.rankingsEnabled && (
      <Card>
        <CardHeader
          title="CLASIFICACIÓN DE LA COMUNIDAD"
            action={
              <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
                {([["week", "Semanal"], ["month", "Mensual"]] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPeriod(id)}
                    aria-pressed={period === id}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      period === id
                        ? "bg-stadio-red text-white"
                        : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            }
          />
          <CardBody className="space-y-2">
            {ranking.map((e) => (
              <div
                key={e.position}
                className={`flex items-center gap-3 rounded-xl border p-3 ${
                  e.isCurrent ? "border-stadio-red/40 bg-stadio-red/5" : "border-gray-100 dark:border-white/10"
                }`}
              >
                <span className="w-5 shrink-0 text-center text-sm font-extrabold text-stadio-gray">{e.position}</span>
                <CommunityAvatar userId={e.userId} initials={e.initials} size="sm" />
                {e.isCurrent ? (
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-stadio-black dark:text-white">
                    {e.name}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(`/client/community/user/${e.userId}`)}
                    className="min-w-0 flex-1 truncate text-left text-sm font-semibold text-stadio-black hover:text-stadio-red dark:text-white dark:hover:text-red-300"
                  >
                    {e.name}
                  </button>
                )}
                <span className="shrink-0 text-sm font-bold text-stadio-black dark:text-white">{e.points.toLocaleString("es-ES")}</span>
                {e.isCurrent && <Badge variant="error">Tú</Badge>}
              </div>
            ))}
          </CardBody>
      </Card>
      )}

      {settings.activityEnabled && (
      <Card>
        <CardHeader title="ACTIVIDAD RECIENTE" subtitle="Lo último de la comunidad" />
        <CardBody className="space-y-3">
          {visibleActivity.length === 0 && (
            <p className="text-sm text-stadio-gray dark:text-white/50">No hay actividad pública en este momento.</p>
          )}
          {visibleActivity.map((item) => {
            const liked = Boolean(likes[item.id]);
            return (
              <div key={item.id} className="flex items-start gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <CommunityAvatar userId={item.userId} initials={item.initials} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-stadio-gray-dark dark:text-white/70">
                    <button
                      type="button"
                      onClick={() => navigate(`/client/community/user/${item.userId}`)}
                      className="font-bold text-stadio-black hover:text-stadio-red dark:text-white dark:hover:text-red-300"
                    >
                      {item.name}
                    </button>{" "}
                    {item.text}
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/40">{item.time}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLike(item.id)}
                  aria-pressed={liked}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    liked
                      ? "bg-stadio-red/10 text-stadio-red"
                      : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  <Heart size={14} fill={liked ? "currentColor" : "none"} />
                  {liked ? "Te gusta" : "Me gusta"}
                </button>
              </div>
            );
          })}
        </CardBody>
      </Card>
      )}

      <Modal
        open={progressChallenge !== null}
        onClose={() => setProgressChallenge(null)}
        title={progressChallenge?.name ?? ""}
      >
        {progressChallenge && <ChallengeProgress challenge={progressChallenge} />}
      </Modal>
    </div>
  );
}
