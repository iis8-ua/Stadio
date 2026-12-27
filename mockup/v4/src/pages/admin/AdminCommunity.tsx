import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Medal,
  Pencil,
  Plus,
  Search,
  Star,
  Target,
  Trash2,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Confirmation } from "../../components/Confirmation";
import { EmptyState } from "../../components/EmptyState";
import { Field, Input, Select, Textarea } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { ImageUrlInput } from "../../components/ImageUrlInput";
import { StatCard } from "../../components/StatCard";
import { ToggleSwitch } from "../../components/ToggleSwitch";
import { useToast } from "../../hooks/useToast";
import {
  COMMUNITY_MEMBERS,
  DIFFICULTY_LABEL,
  type ChallengeDifficulty,
} from "../../features/community/communityData";
import {
  achievementUnlockedBy,
  challengeAdminStatus,
  deleteCommunityAchievement,
  deleteCommunityChallenge,
  getChallengeParticipants,
  getCommunitySummary,
  getUserPeriodPoints,
  getUserPoints,
  saveCommunityAchievement,
  saveCommunityChallenge,
  saveCommunitySettings,
  setCommunityActivityVisibility,
  savePointRule,
  toggleChallengeFeatured,
  useCommunityAchievements,
  useCommunityActivity,
  useCommunityChallenges,
  useCommunityModeration,
  useCommunitySettings,
  usePointMovements,
  usePointRules,
  type ChallengeAdminStatus,
  type ChallengePeriod,
  type ChallengeUnit,
  type CommunityAchievement,
  type CommunityActivityType,
  type CommunityChallenge,
} from "../../features/community/communityStore";
import {
  deleteCommunityLevel,
  getLevelInfo,
  moveCommunityLevel,
  saveCommunityLevel,
  useCommunityLevels,
  validateCommunityLevels,
  type CommunityLevel,
} from "../../features/community/communityLevels";

type CommunityTab = "summary" | "challenges" | "levels" | "achievements" | "ranking" | "activity" | "settings";

const TABS: { id: CommunityTab; label: string }[] = [
  { id: "summary", label: "Resumen" },
  { id: "challenges", label: "Retos" },
  { id: "levels", label: "Niveles" },
  { id: "achievements", label: "Logros" },
  { id: "ranking", label: "Clasificación" },
  { id: "activity", label: "Actividad" },
  { id: "settings", label: "Configuración" },
];

const CHALLENGE_STATUS: Record<ChallengeAdminStatus, { label: string; variant: "success" | "info" | "warning" | "neutral" | "error" }> = {
  draft: { label: "Borrador", variant: "warning" },
  scheduled: { label: "Programado", variant: "info" },
  active: { label: "Activo", variant: "success" },
  finished: { label: "Finalizado", variant: "neutral" },
  disabled: { label: "Desactivado", variant: "error" },
};

const ACTIVITY_LABEL: Record<CommunityActivityType, string> = {
  challenge_completed: "Reto completado",
  achievement: "Logro conseguido",
  level_up: "Subida de nivel",
  goal: "Objetivo alcanzado",
  streak: "Racha de entrenamiento",
};

const UNITS: ChallengeUnit[] = [
  "entrenamientos",
  "sesiones de fuerza",
  "días de entrenamiento",
  "sesiones",
  "dominadas",
  "kg",
];
const PERIODS: { id: ChallengePeriod; label: string }[] = [
  { id: "weekly", label: "Semanal" },
  { id: "monthly", label: "Mensual" },
  { id: "custom", label: "Personalizado" },
];

function nextId(prefix: string, sequence: { value: number }, existing: Array<{ id: string }>): string {
  let id = "";
  do {
    sequence.value += 1;
    id = `${prefix}-${sequence.value}`;
  } while (existing.some((item) => item.id === id));
  return id;
}

const challengeCounter = { value: 0 };
const levelCounter = { value: 0 };
const achievementCounter = { value: 0 };

function formatDate(value: string | undefined): string {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function memberName(id: string): string {
  return COMMUNITY_MEMBERS.find((member) => member.id === id)?.name ?? id;
}

export function AdminCommunity() {
  const [tab, setTab] = useState<CommunityTab>("summary");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">Comunidad</h1>
        <p className="mt-1 text-sm text-stadio-gray dark:text-white/50">
          Gestiona los retos, niveles, logros y participación de los socios en la comunidad STADIO.
        </p>
      </div>

      <div role="tablist" aria-label="Secciones de comunidad" className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
              tab === id
                ? "bg-stadio-red text-white"
                : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
            }`}
          >
            {label.toUpperCase()}
          </button>
        ))}
      </div>

      {tab === "summary" && <SummaryPanel />}
      {tab === "challenges" && <ChallengesPanel />}
      {tab === "levels" && <LevelsPanel />}
      {tab === "achievements" && <AchievementsPanel />}
      {tab === "ranking" && <RankingPanel />}
      {tab === "activity" && <ActivityPanel />}
      {tab === "settings" && <SettingsPanel />}
    </div>
  );
}

function SummaryPanel() {
  useCommunityChallenges();
  useCommunityAchievements();
  useCommunityActivity();
  usePointMovements();
  const summary = getCommunitySummary();
  const activity = useCommunityActivity();

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <StatCard label="Miembros participantes" value={String(summary.members)} icon={<Users size={19} />} />
        <StatCard label="Retos activos" value={String(summary.activeChallenges)} icon={<Target size={19} />} />
        <StatCard label="Retos completados" value={String(summary.completions)} icon={<Trophy size={19} />} />
        <StatCard label="Logros conseguidos" value={String(summary.achievements)} icon={<Medal size={19} />} />
        <StatCard label="Puntos acumulados" value={summary.points.toLocaleString("es-ES")} icon={<Zap size={19} />} />
        <StatCard label="Activos esta semana" value={String(summary.activeThisWeek)} icon={<Flame size={19} />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Retos destacados" subtitle="Mayor participación" />
          <CardBody className="space-y-2">
            {summary.featuredChallenges.length === 0 ? (
              <p className="text-sm text-stadio-gray dark:text-white/50">No hay retos activos.</p>
            ) : summary.featuredChallenges.map(({ challenge, participants, completionPct }) => (
              <div key={challenge.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red"><Target size={16} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{challenge.name}</p>
                  <p className="text-xs text-stadio-gray">{participants} participantes · {completionPct}% completado</p>
                </div>
                <Badge variant={challenge.featured ? "info" : "neutral"}>{challenge.featured ? "Destacado" : "Activo"}</Badge>
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Usuarios destacados" subtitle="Mayor puntuación acumulada" />
          <CardBody className="space-y-2">
            {summary.topUsers.map((user) => (
              <div key={user.userId} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{user.name}</p>
                  <p className="text-xs text-stadio-gray">{user.levelName} · nivel {user.level}</p>
                </div>
                <span className="text-sm font-bold text-stadio-black dark:text-white">{user.totalPoints.toLocaleString("es-ES")} pts</span>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Actividad reciente" subtitle="Últimas acciones de la comunidad" />
        <CardBody className="space-y-2">
          {activity.length === 0 ? (
            <p className="text-sm text-stadio-gray dark:text-white/50">Sin actividad registrada.</p>
          ) : activity.slice(0, 6).map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div>
                <p className="text-sm text-stadio-gray-dark dark:text-white/70"><span className="font-bold text-stadio-black dark:text-white">{item.name}</span> {item.text}</p>
                <p className="text-xs text-stadio-gray">{ACTIVITY_LABEL[item.type]} · {formatDateTime(item.createdAt)}</p>
              </div>
              {!item.visible && <Badge variant="neutral">Oculta</Badge>}
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}


function ChallengesPanel() {
  const challenges = useCommunityChallenges();
  const { notify } = useToast();
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [draft, setDraft] = useState<CommunityChallenge | null>(null);
  const [detail, setDetail] = useState<CommunityChallenge | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommunityChallenge | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const filtered = challenges
    .filter((challenge) => challenge.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((challenge) => difficulty === "all" || challenge.difficulty === difficulty)
    .filter((challenge) => status === "all" || challengeAdminStatus(challenge) === status)
    .sort((a, b) => participantCount(b) - participantCount(a));

  const openNew = () => {
    setErrors([]);
    setDraft({
      id: nextId("challenge-admin", challengeCounter, challenges),
      name: "",
      description: "",
      shortDescription: "",
      fullDescription: "",
      icon: Target,
      difficulty: "medium",
      deadline: "—",
      participants: 0,
      goal: 10,
      progress: 0,
      joined: false,
      unit: "entrenamientos",
      period: "monthly",
      points: 100,
      adminStatus: "draft",
      featured: false,
      joinable: true,
    });
  };

  const openEdit = (challenge: CommunityChallenge) => {
    setErrors([]);
    setDraft({ ...challenge });
  };

  const save = () => {
    if (!draft) return;
    const nextErrors: string[] = [];
    if (!draft.name.trim()) nextErrors.push("El nombre es obligatorio.");
    if (!draft.shortDescription.trim()) nextErrors.push("La descripción corta es obligatoria.");
    if (!draft.fullDescription.trim()) nextErrors.push("La descripción completa es obligatoria.");
    if (!draft.unit.trim()) nextErrors.push("La unidad es obligatoria.");
    if (!Number.isFinite(draft.goal) || draft.goal < 1) nextErrors.push("El objetivo debe ser mayor que cero.");
    if (!Number.isFinite(draft.points) || draft.points < 0) nextErrors.push("Los puntos no pueden ser negativos.");
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) nextErrors.push("La fecha de inicio no puede ser posterior a la de fin.");
    if (draft.adminStatus === "scheduled" && !draft.startDate) nextErrors.push("Un reto programado necesita fecha de inicio.");
    setErrors(nextErrors);
    if (nextErrors.length > 0) return;
    saveCommunityChallenge({
      ...draft,
      name: draft.name.trim(),
      shortDescription: draft.shortDescription.trim(),
      fullDescription: draft.fullDescription.trim(),
      description: draft.shortDescription.trim(),
      unit: draft.unit.trim(),
      deadline: draft.endDate ? `Hasta el ${formatDate(draft.endDate)}` : draft.deadline,
      participants: participantCount(draft),
    });
    notify(draft.id.startsWith("challenge-admin-") ? "Reto creado" : "Reto actualizado", "success");
    setDraft(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteCommunityChallenge(deleteTarget.id);
    if (!result.ok) {
      notify(result.error ?? "No se pudo eliminar el reto", "error");
    } else {
      notify("Reto eliminado", "info");
      setDeleteTarget(null);
    }
  };

  function participantCount(challenge: CommunityChallenge): number {
    return challenges.find((item) => item.id === challenge.id)?.participants ?? challenge.participants;
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Retos"
          subtitle={`${challenges.length} retos configurados`}
          action={<Button size="sm" onClick={openNew}><Plus size={14} /> NUEVO RETO</Button>}
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="relative self-end">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar retos..." className="pl-9" aria-label="Buscar retos" />
            </div>
            <Field label="Dificultad">
              <Select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
                <option value="all">Todas</option>
                {(Object.keys(DIFFICULTY_LABEL) as ChallengeDifficulty[]).map((item) => <option key={item} value={item}>{DIFFICULTY_LABEL[item]}</option>)}
              </Select>
            </Field>
            <Field label="Estado">
              <Select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="all">Todos</option>
                {(Object.keys(CHALLENGE_STATUS) as ChallengeAdminStatus[]).map((item) => <option key={item} value={item}>{CHALLENGE_STATUS[item].label}</option>)}
              </Select>
            </Field>
            <p className="self-end text-xs text-stadio-gray">{filtered.length} resultados</p>
          </div>

          {filtered.length === 0 ? (
            <EmptyState title="Sin retos" message="Crea un reto o cambia los filtros." />
          ) : (
            <div className="space-y-2">
              {filtered.map((challenge) => {
                const state = challengeAdminStatus(challenge);
                return (
                  <div key={challenge.id} className="rounded-xl border border-gray-100 p-3 dark:border-white/10">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-bold text-stadio-black dark:text-white">{challenge.name}</p>
                          <Badge variant={CHALLENGE_STATUS[state].variant} dot>{CHALLENGE_STATUS[state].label}</Badge>
                          {challenge.featured && <Badge variant="error" dot>Destacado</Badge>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-stadio-gray dark:text-white/50">{challenge.shortDescription}</p>
                        <p className="mt-1 text-[11px] text-stadio-gray">
                          {DIFFICULTY_LABEL[challenge.difficulty]} · {challenge.goal} {challenge.unit} · {challenge.points} pts · {challenge.participants} participantes
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Button variant="ghost" size="sm" onClick={() => toggleChallengeFeatured(challenge.id)} aria-label="Destacar reto"><Star size={14} className={challenge.featured ? "fill-stadio-red text-stadio-red" : ""} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDetail(challenge)} aria-label="Ver detalle"><Eye size={14} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(challenge)} aria-label="Editar reto"><Pencil size={14} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(challenge)} aria-label="Eliminar reto"><Trash2 size={14} /></Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id.startsWith("challenge-admin-") ? "Nuevo reto" : "Editar reto"} size="xl">
        {draft && (
          <div className="space-y-4">
            {errors.map((error) => <p key={error} className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30">{error}</p>)}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre"><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
              <Field label="Dificultad"><Select value={draft.difficulty} onChange={(event) => setDraft({ ...draft, difficulty: event.target.value as ChallengeDifficulty })}>{(Object.keys(DIFFICULTY_LABEL) as ChallengeDifficulty[]).map((item) => <option key={item} value={item}>{DIFFICULTY_LABEL[item]}</option>)}</Select></Field>
              <Field label="Descripción corta"><Input value={draft.shortDescription} onChange={(event) => setDraft({ ...draft, shortDescription: event.target.value })} /></Field>
              <div className="sm:col-span-2">
                <ImageUrlInput label="Imagen o icono del reto" value={draft.image} onChange={(image) => setDraft({ ...draft, image })} />
              </div>
              <div className="sm:col-span-2"><Field label="Descripción completa"><Textarea rows={3} value={draft.fullDescription} onChange={(event) => setDraft({ ...draft, fullDescription: event.target.value })} /></Field></div>
              <Field label="Objetivo (cantidad)"><Input type="number" min={1} value={draft.goal} onChange={(event) => setDraft({ ...draft, goal: Number(event.target.value) })} /></Field>
              <div>
                <Field label="Unidad">
                  <Input
                    list="challenge-unit-options"
                    value={draft.unit}
                    onChange={(event) => setDraft({ ...draft, unit: event.target.value })}
                    placeholder="Ej. entrenamientos, kg, dominadas…"
                  />
                </Field>
                <datalist id="challenge-unit-options">
                  {UNITS.map((unit) => (
                    <option key={unit} value={unit} />
                  ))}
                </datalist>
              </div>
              <Field label="Periodo"><Select value={draft.period} onChange={(event) => setDraft({ ...draft, period: event.target.value as ChallengePeriod })}>{PERIODS.map((period) => <option key={period.id} value={period.id}>{period.label}</option>)}</Select></Field>
              <Field label="Puntos de recompensa"><Input type="number" min={0} value={draft.points} onChange={(event) => setDraft({ ...draft, points: Number(event.target.value) })} /></Field>
              <Field label="Fecha de inicio"><Input type="date" value={draft.startDate ?? ""} onChange={(event) => setDraft({ ...draft, startDate: event.target.value })} /></Field>
              <Field label="Fecha de finalización"><Input type="date" value={draft.endDate ?? ""} onChange={(event) => setDraft({ ...draft, endDate: event.target.value })} /></Field>
              <Field label="Estado"><Select value={draft.adminStatus} onChange={(event) => setDraft({ ...draft, adminStatus: event.target.value as ChallengeAdminStatus })}>{(Object.keys(CHALLENGE_STATUS) as ChallengeAdminStatus[]).map((item) => <option key={item} value={item}>{CHALLENGE_STATUS[item].label}</option>)}</Select></Field>
              <Field label="Límite de participantes (opcional)"><Input type="number" min={1} value={draft.maxParticipants ?? ""} onChange={(event) => setDraft({ ...draft, maxParticipants: event.target.value ? Number(event.target.value) : undefined })} /></Field>
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60"><input type="checkbox" checked={draft.featured} onChange={(event) => setDraft({ ...draft, featured: event.target.checked })} /> Destacar en Clientes</label>
              <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60"><input type="checkbox" checked={draft.joinable} onChange={(event) => setDraft({ ...draft, joinable: event.target.checked })} /> Permitir nuevas participaciones</label>
            </div>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button onClick={save}>GUARDAR RETO</Button></div>
          </div>
        )}
      </Modal>

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.name ?? "Reto"} size="lg">
        {detail && <ChallengeDetail challenge={detail} />}
      </Modal>

      <Confirmation open={deleteTarget !== null} title="Eliminar reto" message={`¿Eliminar "${deleteTarget?.name ?? ""}"? No se puede eliminar si tiene participantes.`} confirmLabel="Eliminar" danger onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </>
  );
}

function ChallengeDetail({ challenge }: { challenge: CommunityChallenge }) {
  const participants = getChallengeParticipants(challenge.id);
  const completed = participants.filter((participant) => participant.completed).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Badge variant={CHALLENGE_STATUS[challengeAdminStatus(challenge)].variant} dot>{CHALLENGE_STATUS[challengeAdminStatus(challenge)].label}</Badge>
        <Badge variant="neutral">{DIFFICULTY_LABEL[challenge.difficulty]}</Badge>
        {challenge.featured && <Badge variant="error">Destacado</Badge>}
      </div>
      <p className="text-sm text-stadio-gray-dark dark:text-white/70">{challenge.fullDescription}</p>
      <div className="grid gap-2 text-xs text-stadio-gray dark:text-white/60 sm:grid-cols-2">
        <p><span className="font-bold">Objetivo:</span> {challenge.goal} {challenge.unit}</p>
        <p><span className="font-bold">Puntos:</span> {challenge.points}</p>
        <p><span className="font-bold">Periodo:</span> {formatDate(challenge.startDate)} - {formatDate(challenge.endDate)}</p>
        <p><span className="font-bold">Participantes:</span> {participants.length} · {completed} completados</p>
      </div>
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Participantes</p>
        {participants.length === 0 ? <p className="text-sm text-stadio-gray">Sin participantes.</p> : participants.map((participant) => (
          <div key={participant.userId} className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 p-2 text-xs dark:border-white/10">
            <span className="font-semibold text-stadio-black dark:text-white">{participant.name}</span>
            <span className="text-stadio-gray">{participant.progress}/{challenge.goal} · {participant.completed ? "Completado" : "En curso"}{participant.pointsAwarded ? " · puntos concedidos" : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LevelsPanel() {
  const levels = useCommunityLevels();
  usePointMovements();
  const { notify } = useToast();
  const [draft, setDraft] = useState<CommunityLevel | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommunityLevel | null>(null);
  const ordered = [...levels].sort((a, b) => a.order - b.order);

  const usersInLevel = (level: CommunityLevel) =>
    COMMUNITY_MEMBERS.filter((member) => getLevelInfo(getUserPoints(member.id), levels).level === level.level).length;

  const openNew = () => setDraft({
    id: nextId("level-admin", levelCounter, levels),
    level: levels.length + 1,
    name: "",
    minPoints: 0,
    description: "",
    color: "#d71920",
    active: true,
    order: levels.length,
  });

  const save = () => {
    if (!draft) return;
    const candidate = levels.some((level) => level.id === draft.id)
      ? levels.map((level) => (level.id === draft.id ? draft : level))
      : [...levels, draft];
    const error = validateCommunityLevels(candidate);
    if (error) {
      notify(error, "error");
      return;
    }
    saveCommunityLevel({ ...draft, name: draft.name.trim(), description: draft.description.trim() });
    notify(levels.some((level) => level.id === draft.id) ? "Nivel actualizado" : "Nivel creado", "success");
    setDraft(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (usersInLevel(deleteTarget) > 0) {
      notify("No se puede eliminar un nivel con usuarios asignados.", "error");
      setDeleteTarget(null);
      return;
    }
    const result = deleteCommunityLevel(deleteTarget.id);
    if (!result.ok) notify(result.error ?? "No se pudo eliminar", "error");
    else notify("Nivel eliminado", "info");
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="space-y-4">
        <Card>
          <CardHeader title="Escala de progresión" subtitle="Los niveles se calculan automáticamente a partir de los puntos acumulados" action={<Button size="sm" onClick={openNew}><Plus size={14} /> NUEVO NIVEL</Button>} />
          <CardBody>
            <div className="flex snap-x gap-2 overflow-x-auto pb-2">
              {ordered.map((level, index) => {
                const users = usersInLevel(level);
                return (
                  <div key={level.id} className="min-w-[190px] snap-start rounded-xl border border-gray-100 p-3 dark:border-white/10" style={{ borderTopColor: level.color, borderTopWidth: 4 }}>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Nivel {level.level}</span>
                      <Badge variant={level.active ? "success" : "neutral"} dot>{level.active ? "Activo" : "Inactivo"}</Badge>
                    </div>
                    <p className="mt-2 text-base font-extrabold text-stadio-black dark:text-white">{level.name}</p>
                    <p className="mt-1 text-xs text-stadio-gray">{level.minPoints.toLocaleString("es-ES")} puntos</p>
                    <p className="mt-2 text-xs text-stadio-gray dark:text-white/50">{level.description}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] text-stadio-gray">{users} usuarios</span>
                      <div className="flex gap-0.5">
                        <Button variant="ghost" size="sm" disabled={index === 0} onClick={() => moveCommunityLevel(level.id, -1)} aria-label="Mover nivel arriba"><ArrowUp size={13} /></Button>
                        <Button variant="ghost" size="sm" disabled={index === ordered.length - 1} onClick={() => moveCommunityLevel(level.id, 1)} aria-label="Mover nivel abajo"><ArrowDown size={13} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDraft({ ...level })} aria-label="Editar nivel"><Pencil size={13} /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(level)} aria-label="Eliminar nivel"><Trash2 size={13} /></Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Niveles configurados" subtitle="Umbrales, estado y usuarios asignados" />
          <CardBody className="space-y-2">
            {ordered.map((level) => (
              <div key={level.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <span className="h-8 w-1.5 rounded-full" style={{ backgroundColor: level.color }} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{level.name} <span className="text-xs font-normal text-stadio-gray">· nivel {level.level}</span></p>
                  <p className="text-xs text-stadio-gray">{level.minPoints.toLocaleString("es-ES")} pts · {usersInLevel(level)} usuarios</p>
                </div>
                <Badge variant={level.active ? "success" : "neutral"} dot>{level.active ? "Activo" : "Inactivo"}</Badge>
                <Button variant="secondary" size="sm" onClick={() => setDraft({ ...level })}>Editar</Button>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id.startsWith("level-admin-") ? "Nuevo nivel" : "Editar nivel"}>
        {draft && (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nombre"><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
              <Field label="Puntos mínimos"><Input type="number" min={0} value={draft.minPoints} onChange={(event) => setDraft({ ...draft, minPoints: Number(event.target.value) })} /></Field>
              <Field label="Color"><Input type="color" value={draft.color} onChange={(event) => setDraft({ ...draft, color: event.target.value })} /></Field>
              <Field label="Estado"><Select value={draft.active ? "active" : "inactive"} onChange={(event) => setDraft({ ...draft, active: event.target.value === "active" })}><option value="active">Activo</option><option value="inactive">Inactivo</option></Select></Field>
              <div className="sm:col-span-2"><Field label="Descripción"><Textarea rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field></div>
            </div>
            <p className="text-xs text-stadio-gray dark:text-white/50">El primer nivel activo debe tener 0 puntos y los umbrales no pueden duplicarse.</p>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button onClick={save}>GUARDAR NIVEL</Button></div>
          </div>
        )}
      </Modal>

      <Confirmation open={deleteTarget !== null} title="Eliminar nivel" message={`¿Eliminar el nivel "${deleteTarget?.name ?? ""}"? Solo es posible si no tiene usuarios asignados.`} confirmLabel="Eliminar" danger onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </>
  );
}

function AchievementsPanel() {
  const achievements = useCommunityAchievements();
  const { notify } = useToast();
  const [draft, setDraft] = useState<CommunityAchievement | null>(null);
  const [detail, setDetail] = useState<CommunityAchievement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommunityAchievement | null>(null);

  const openNew = () => setDraft({
    id: nextId("achievement-admin", achievementCounter, achievements),
    name: "",
    description: "",
    icon: Medal,
    unlocked: false,
    category: "General",
    conditionType: "Entrenamientos realizados",
    conditionValue: 1,
    points: 50,
    active: true,
  });

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim() || !draft.description.trim()) {
      notify("Nombre y descripción son obligatorios.", "error");
      return;
    }
    if (!Number.isFinite(draft.points) || draft.points < 0) {
      notify("Los puntos no pueden ser negativos.", "error");
      return;
    }
    saveCommunityAchievement({ ...draft, name: draft.name.trim(), description: draft.description.trim(), conditionValue: Math.max(1, draft.conditionValue) });
    notify("Logro guardado", "success");
    setDraft(null);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteCommunityAchievement(deleteTarget.id);
    if (!result.ok) notify(result.error ?? "No se pudo eliminar", "error");
    else notify("Logro eliminado", "info");
    setDeleteTarget(null);
  };

  return (
    <>
      <Card>
        <CardHeader title="Logros" subtitle={`${achievements.length} logros configurados`} action={<Button size="sm" onClick={openNew}><Plus size={14} /> NUEVO LOGRO</Button>} />
        <CardBody className="space-y-2">
          {achievements.length === 0 ? <EmptyState title="Sin logros" message="Crea el primer logro de la comunidad." /> : achievements.map((achievement) => {
            const Icon = achievement.icon;
            const unlocked = achievementUnlockedBy(achievement.id).length;
            return (
              <div key={achievement.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red"><Icon size={18} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-stadio-black dark:text-white">{achievement.name}</p>
                  <p className="text-xs text-stadio-gray">{achievement.category} · {achievement.conditionType}: {achievement.conditionValue} · {achievement.points} pts</p>
                </div>
                <Badge variant={achievement.active ? "success" : "neutral"} dot>{achievement.active ? "Activo" : "Inactivo"}</Badge>
                <Badge variant="neutral">{unlocked} conseguidos</Badge>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setDetail(achievement)} aria-label="Ver logro"><Eye size={14} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDraft({ ...achievement })} aria-label="Editar logro"><Pencil size={14} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(achievement)} aria-label="Eliminar logro"><Trash2 size={14} /></Button>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>

      <Modal open={draft !== null} onClose={() => setDraft(null)} title={draft?.id.startsWith("achievement-admin-") ? "Nuevo logro" : "Editar logro"}>
        {draft && (
          <div className="space-y-3">
            <Field label="Nombre"><Input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="Descripción"><Textarea rows={2} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Categoría"><Input value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} /></Field>
              <Field label="Tipo de condición"><Input value={draft.conditionType} onChange={(event) => setDraft({ ...draft, conditionType: event.target.value })} /></Field>
              <Field label="Cantidad necesaria"><Input type="number" min={1} value={draft.conditionValue} onChange={(event) => setDraft({ ...draft, conditionValue: Number(event.target.value) })} /></Field>
              <Field label="Puntos"><Input type="number" min={0} value={draft.points} onChange={(event) => setDraft({ ...draft, points: Number(event.target.value) })} /></Field>
              <Field label="Estado"><Select value={draft.active ? "active" : "inactive"} onChange={(event) => setDraft({ ...draft, active: event.target.value === "active" })}><option value="active">Activo</option><option value="inactive">Inactivo</option></Select></Field>
            </div>
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDraft(null)}>Cancelar</Button><Button onClick={save}>GUARDAR LOGRO</Button></div>
          </div>
        )}
      </Modal>

      <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.name ?? "Logro"}>
        {detail && (
          <div className="space-y-3">
            <p className="text-sm text-stadio-gray-dark dark:text-white/70">{detail.description}</p>
            <p className="text-xs text-stadio-gray">Condición: {detail.conditionType} · {detail.conditionValue} · {detail.points} puntos</p>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-stadio-gray">Usuarios que lo han conseguido</p>
              {achievementUnlockedBy(detail.id).length === 0 ? <p className="mt-1 text-sm text-stadio-gray">Ninguno todavía.</p> : achievementUnlockedBy(detail.id).map((userId) => <p key={userId} className="mt-1 text-sm text-stadio-dark dark:text-white/70">{memberName(userId)}</p>)}
            </div>
          </div>
        )}
      </Modal>

      <Confirmation open={deleteTarget !== null} title="Eliminar logro" message={`No se puede eliminar "${deleteTarget?.name ?? ""}" si ya lo han conseguido usuarios.`} confirmLabel="Eliminar" danger onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </>
  );
}

function RankingPanel() {
  usePointMovements();
  const [query, setQuery] = useState("");
  const rows = COMMUNITY_MEMBERS
    .map((member) => {
      const total = getUserPoints(member.id);
      const level = getLevelInfo(total);
      return {
        ...member,
        week: getUserPeriodPoints(member.id, "week"),
        month: getUserPeriodPoints(member.id, "month"),
        total,
        level: level.level,
        levelName: level.name,
      };
    })
    .filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => b.total - a.total);

  return (
    <Card>
      <CardHeader title="Clasificación" subtitle="Calculada automáticamente a partir de los movimientos de puntos" />
      <CardBody className="space-y-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar usuario..." className="pl-9" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead><tr className="border-b border-gray-100 text-stadio-gray dark:border-white/10"><th className="py-2 pr-3">#</th><th className="py-2 pr-3">Usuario</th><th className="py-2 pr-3">Semanal</th><th className="py-2 pr-3">Mensual</th><th className="py-2 pr-3">Total</th><th className="py-2">Nivel</th></tr></thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id} className="border-b border-gray-50 last:border-0 dark:border-white/5">
                  <td className="py-2 pr-3 font-bold text-stadio-gray">{index + 1}</td>
                  <td className="py-2 pr-3 font-semibold text-stadio-black dark:text-white">{row.name}</td>
                  <td className="py-2 pr-3 text-stadio-gray">{row.week.toLocaleString("es-ES")}</td>
                  <td className="py-2 pr-3 text-stadio-gray">{row.month.toLocaleString("es-ES")}</td>
                  <td className="py-2 pr-3 font-bold text-stadio-black dark:text-white">{row.total.toLocaleString("es-ES")}</td>
                  <td className="py-2 text-stadio-gray">Nivel {row.level} · {row.levelName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardBody>
    </Card>
  );
}

function ActivityPanel() {
  const activity = useCommunityActivity();
  const moderation = useCommunityModeration();
  const { notify } = useToast();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [visibility, setVisibility] = useState("all");

  const filtered = activity
    .filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()) || item.text.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((item) => type === "all" || item.type === type)
    .filter((item) => visibility === "all" || (visibility === "visible" ? item.visible : !item.visible));

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Actividad de la comunidad" subtitle="Modera la actividad visible para los clientes" />
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative self-end">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar actividad..." className="pl-9" />
            </div>
            <Field label="Tipo"><Select value={type} onChange={(event) => setType(event.target.value)}><option value="all">Todos</option>{(Object.keys(ACTIVITY_LABEL) as CommunityActivityType[]).map((item) => <option key={item} value={item}>{ACTIVITY_LABEL[item]}</option>)}</Select></Field>
            <Field label="Visibilidad"><Select value={visibility} onChange={(event) => setVisibility(event.target.value)}><option value="all">Todas</option><option value="visible">Visibles</option><option value="hidden">Ocultas</option></Select></Field>
          </div>
          {filtered.length === 0 ? <EmptyState title="Sin actividad" message="No hay actividad con esos filtros." /> : filtered.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-stadio-gray-dark dark:text-white/70"><span className="font-bold text-stadio-black dark:text-white">{item.name}</span> {item.text}</p>
                <p className="text-xs text-stadio-gray">{ACTIVITY_LABEL[item.type]} · {formatDateTime(item.createdAt)}</p>
              </div>
              <Badge variant={item.visible ? "success" : "neutral"} dot>{item.visible ? "Visible" : "Oculta"}</Badge>
              <Button variant="secondary" size="sm" onClick={() => { setCommunityActivityVisibility(item.id, !item.visible); notify(item.visible ? "Actividad ocultada" : "Actividad restaurada", "info"); }}>
                {item.visible ? <EyeOff size={14} /> : <Eye size={14} />} {item.visible ? "Ocultar" : "Restaurar"}
              </Button>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Historial de moderación" subtitle="Cambios de visibilidad de actividad" />
        <CardBody className="space-y-2">
          {moderation.length === 0 ? <p className="text-sm text-stadio-gray dark:text-white/50">Sin acciones de moderación.</p> : moderation.slice(0, 10).map((entry) => {
            const target = activity.find((item) => item.id === entry.activityId);
            const text = entry.activityText ?? (target ? `${target.name} ${target.text}` : "Actividad de la comunidad");
            const activityType = entry.activityType ?? target?.type;
            const hidden = entry.action === "hidden";
            return (
              <div key={entry.id} className="rounded-xl border border-gray-100 p-3 text-xs dark:border-white/10">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-bold text-stadio-black dark:text-white">
                      {hidden ? <EyeOff size={14} className="shrink-0 text-stadio-gray" /> : <Eye size={14} className="shrink-0 text-stadio-gray" />}
                      {hidden ? "Actividad ocultada a los clientes" : "Actividad restaurada para los clientes"}
                    </p>
                    <p className="mt-1 text-stadio-gray-dark dark:text-white/70">«{text}»</p>
                  </div>
                  <div className="shrink-0 text-right text-stadio-gray">
                    {activityType && <Badge variant="neutral">{ACTIVITY_LABEL[activityType]}</Badge>}
                    <p className="mt-1.5">{entry.user} · {formatDateTime(entry.at)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </CardBody>
      </Card>
    </div>
  );
}

function SettingsPanel() {
  const settings = useCommunitySettings();
  const rules = usePointRules();
  const movements = usePointMovements();
  const { notify } = useToast();
  const [draft, setDraft] = useState({ ...settings, streak: { ...settings.streak } });

  const save = () => {
    saveCommunitySettings(draft);
    notify("Configuración de la comunidad guardada", "success");
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Sistema de puntos" subtitle="Reglas de concesión de puntos y registro histórico" action={<Zap size={18} className="text-stadio-gray" />} />
        <CardBody className="space-y-3">
          {rules.map((rule) => (
            <div key={rule.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-stadio-black dark:text-white">{rule.name}</p>
                <p className="text-xs text-stadio-gray">{rule.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Input type="number" min={0} value={rule.points} onChange={(event) => savePointRule({ ...rule, points: Number(event.target.value) })} className="w-24" aria-label={`Puntos de ${rule.name}`} />
                <ToggleSwitch checked={rule.active} onChange={() => savePointRule({ ...rule, active: !rule.active })} label={`Activar ${rule.name}`} />
              </div>
            </div>
          ))}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead><tr className="border-b border-gray-100 text-stadio-gray dark:border-white/10"><th className="py-2 pr-3">Usuario</th><th className="py-2 pr-3">Motivo</th><th className="py-2 pr-3">Puntos</th><th className="py-2">Fecha</th></tr></thead>
              <tbody>
                {movements.slice(0, 10).map((movement) => (
                  <tr key={movement.id} className="border-b border-gray-50 last:border-0 dark:border-white/5">
                    <td className="py-2 pr-3 font-semibold text-stadio-black dark:text-white">{memberName(movement.userId)}</td>
                    <td className="py-2 pr-3 text-stadio-gray">{movement.reason}</td>
                    <td className="py-2 pr-3 font-bold text-stadio-green">+{movement.points}</td>
                    <td className="py-2 text-stadio-gray">{formatDateTime(movement.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Rachas de entrenamiento" subtitle="Cómo se calcula una racha" />
          <CardBody className="space-y-3">
            <Field label="Actividad que cuenta"><Input value={draft.streak.activity} onChange={(event) => setDraft({ ...draft, streak: { ...draft.streak, activity: event.target.value } })} /></Field>
            <Field label="Día completado"><Input value={draft.streak.completedDayRule} onChange={(event) => setDraft({ ...draft, streak: { ...draft.streak, completedDayRule: event.target.value } })} /></Field>
            <Field label="Días para romper la racha"><Input type="number" min={1} value={draft.streak.breakAfterDays} onChange={(event) => setDraft({ ...draft, streak: { ...draft.streak, breakAfterDays: Number(event.target.value) } })} /></Field>
            <label className="flex items-center gap-2 text-xs font-semibold text-stadio-gray-dark dark:text-white/60"><input type="checkbox" checked={draft.streak.countMultipleSessionsAsOneDay} onChange={(event) => setDraft({ ...draft, streak: { ...draft.streak, countMultipleSessionsAsOneDay: event.target.checked } })} /> Varias sesiones del mismo día cuentan como un día</label>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Visibilidad de la comunidad" subtitle="Qué se muestra en la página de Clientes" />
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10"><span className="text-sm text-stadio-gray-dark dark:text-white/70">Clasificación visible</span><ToggleSwitch checked={draft.rankingsEnabled} onChange={() => setDraft({ ...draft, rankingsEnabled: !draft.rankingsEnabled })} label="Clasificación visible" /></div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 dark:border-white/10"><span className="text-sm text-stadio-gray-dark dark:text-white/70">Actividad reciente visible</span><ToggleSwitch checked={draft.activityEnabled} onChange={() => setDraft({ ...draft, activityEnabled: !draft.activityEnabled })} label="Actividad visible" /></div>
            <Field label="Usuarios visibles en clasificación"><Input type="number" min={1} max={50} value={draft.maxRankingUsers} onChange={(event) => setDraft({ ...draft, maxRankingUsers: Number(event.target.value) })} /></Field>
            <Field label="Actividades visibles"><Input type="number" min={1} max={20} value={draft.maxActivities} onChange={(event) => setDraft({ ...draft, maxActivities: Number(event.target.value) })} /></Field>
          </CardBody>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button onClick={save}><CheckCircle2 size={15} /> GUARDAR CONFIGURACIÓN</Button>
      </div>
    </div>
  );
}
