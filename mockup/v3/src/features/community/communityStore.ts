import { useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CalendarCheck,
  Dumbbell,
  Flame,
  Medal,
  Ribbon,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import {
  ACHIEVEMENTS,
  ACTIVITY,
  CHALLENGES,
  COMMUNITY_MEMBERS,
  DIFFICULTY_POINTS,
  RANKING_MONTHLY,
  RANKING_WEEKLY,
  type Achievement,
  type ActivityItem,
  type Challenge,
  type ChallengeDifficulty,
  type RankingEntry,
} from "./communityData";
import { getLevelInfo } from "./communityLevels";

export type ChallengeAdminStatus = "draft" | "scheduled" | "active" | "finished" | "disabled";
export type ChallengePeriod = "weekly" | "monthly" | "custom";
export type ChallengeUnit = string;
export type CommunityActivityType = "challenge_completed" | "achievement" | "level_up" | "goal" | "streak";

export interface CommunityChallenge extends Challenge {
  shortDescription: string;
  fullDescription: string;
  unit: ChallengeUnit;
  period: ChallengePeriod;
  points: number;
  startDate?: string;
  endDate?: string;
  adminStatus: ChallengeAdminStatus;
  featured: boolean;
  joinable: boolean;
  maxParticipants?: number;
}

export interface ChallengeParticipation {
  challengeId: string;
  userId: string;
  progress: number;
  joinedAt: string;
  completedAt?: string;
  pointsAwarded: boolean;
}

export interface CommunityAchievement extends Achievement {
  category: string;
  conditionType: string;
  conditionValue: number;
  points: number;
  active: boolean;
}

export interface PointMovement {
  id: string;
  userId: string;
  points: number;
  reason: string;
  sourceType: "challenge" | "achievement" | "goal" | "manual";
  sourceId?: string;
  createdAt: string;
}

export interface CommunityActivity extends ActivityItem {
  type: CommunityActivityType;
  createdAt: string;
  visible: boolean;
}

export interface ModerationEntry {
  id: string;
  activityId: string;
  action: "hidden" | "restored";
  at: string;
  user: string;
  activityText?: string;
  activityType?: CommunityActivityType;
}

export interface PointRule {
  id: string;
  name: string;
  description: string;
  event: "challenge_completed" | "achievement_unlocked" | "weekly_goal";
  points: number;
  active: boolean;
}

export interface CommunityVisibilitySettings {
  rankingsEnabled: boolean;
  activityEnabled: boolean;
  maxRankingUsers: number;
  maxActivities: number;
  streak: {
    activity: string;
    completedDayRule: string;
    breakAfterDays: number;
    countMultipleSessionsAsOneDay: boolean;
  };
}

export interface CommunityRankingEntry extends RankingEntry {
  totalPoints: number;
  level: number;
  levelName: string;
}

interface CommunityState {
  challenges: CommunityChallenge[];
  participations: Record<string, Record<string, ChallengeParticipation>>;
  achievements: CommunityAchievement[];
  unlockedBy: Record<string, string[]>;
  points: PointMovement[];
  activity: CommunityActivity[];
  moderation: ModerationEntry[];
  rules: PointRule[];
  settings: CommunityVisibilitySettings;
}

const STORAGE_KEY = "stadio.communityAdmin.v1";
const CURRENT_USER_ID = "israel";
const DIFFICULTY_ICON: Record<ChallengeDifficulty, LucideIcon> = {
  easy: Flame,
  medium: Dumbbell,
  hard: Trophy,
};
const ACHIEVEMENT_ICON: Record<string, LucideIcon> = {
  a1: Dumbbell,
  a2: CalendarCheck,
  a3: Medal,
  a4: Trophy,
  a5: ShieldCheck,
  a6: Ribbon,
};

function dateOffset(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function hash(value: string): number {
  let h = 0;
  for (let index = 0; index < value.length; index += 1) h = (h * 31 + value.charCodeAt(index)) >>> 0;
  return h;
}

function startOfWeek(now = new Date()): Date {
  const date = new Date(now);
  const day = (date.getDay() + 6) % 7;
  date.setDate(date.getDate() - day);
  date.setHours(0, 0, 0, 0);
  return date;
}

function startOfMonth(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function initialChallenges(): CommunityChallenge[] {
  return CHALLENGES.map((challenge, index) => ({
    ...challenge,
    shortDescription: challenge.description,
    fullDescription: challenge.description,
    unit: "entrenamientos",
    period: challenge.goal >= 12 ? "monthly" : challenge.goal <= 3 ? "weekly" : "custom",
    points: DIFFICULTY_POINTS[challenge.difficulty],
    adminStatus: "active",
    featured: index < 2,
    joinable: true,
  }));
}

function initialParticipations(challenges: CommunityChallenge[]): Record<string, Record<string, ChallengeParticipation>> {
  const result: Record<string, Record<string, ChallengeParticipation>> = {};
  for (const [challengeIndex, challenge] of challenges.entries()) {
    const participants: Record<string, ChallengeParticipation> = {};
    for (const [memberIndex, member] of COMMUNITY_MEMBERS.entries()) {
      const isCurrent = member.id === CURRENT_USER_ID;
      const joined = isCurrent ? challenge.joined : hash(`${challenge.id}-${member.id}`) % 3 !== 0;
      if (!joined) continue;
      const rawProgress = isCurrent
        ? challenge.progress
        : hash(`${member.id}-${challenge.id}`) % (challenge.goal + 2);
      const progress = Math.max(0, Math.min(challenge.goal, rawProgress));
      const completed = progress >= challenge.goal;
      participants[member.id] = {
        challengeId: challenge.id,
        userId: member.id,
        progress,
        joinedAt: dateOffset(-(7 + challengeIndex + memberIndex)),
        completedAt: completed ? dateOffset(-(1 + memberIndex)) : undefined,
        pointsAwarded: completed && (isCurrent || memberIndex % 2 === 0),
      };
    }
    result[challenge.id] = participants;
  }
  return result;
}

function initialAchievements(): CommunityAchievement[] {
  const categories: Record<string, { category: string; conditionType: string; conditionValue: number }> = {
    a1: { category: "Entrenamiento", conditionType: "Primer entrenamiento", conditionValue: 1 },
    a2: { category: "Constancia", conditionType: "Días de entrenamiento en una semana", conditionValue: 3 },
    a3: { category: "Volumen", conditionType: "Entrenamientos realizados", conditionValue: 10 },
    a4: { category: "Retos", conditionType: "Retos completados", conditionValue: 1 },
    a5: { category: "Constancia", conditionType: "Semanas consecutivas", conditionValue: 4 },
    a6: { category: "Volumen", conditionType: "Entrenamientos en un mes", conditionValue: 16 },
  };
  return ACHIEVEMENTS.map((achievement) => ({
    ...achievement,
    ...categories[achievement.id],
    points: 50,
    active: true,
  }));
}

function initialUnlocked(achievements: CommunityAchievement[]): Record<string, string[]> {
  return Object.fromEntries(
    achievements.map((achievement, index) => [
      achievement.id,
      achievement.unlocked
        ? COMMUNITY_MEMBERS.filter((_, memberIndex) => memberIndex === 0 || memberIndex > index - 2).map((member) => member.id)
        : COMMUNITY_MEMBERS.filter((_, memberIndex) => memberIndex > 5 && memberIndex < 8).slice(0, index % 2).map((member) => member.id),
    ])
  );
}

function initialPoints(): PointMovement[] {
  const movements: PointMovement[] = [];
  const monthStart = startOfMonth();
  for (const [index, entry] of RANKING_WEEKLY.entries()) {
    movements.push({
      id: `seed-week-${entry.userId}`,
      userId: entry.userId,
      points: entry.points,
      reason: "Puntos de la clasificación semanal",
      sourceType: "goal",
      createdAt: dateOffset(-(index + 1)),
    });
  }
  const weeklyByUser = new Map(RANKING_WEEKLY.map((entry) => [entry.userId, entry.points]));
  for (const [index, entry] of RANKING_MONTHLY.entries()) {
    const delta = Math.max(0, entry.points - (weeklyByUser.get(entry.userId) ?? 0));
    if (delta > 0) {
      const at = new Date(monthStart);
      at.setDate(at.getDate() + 1 + index);
      movements.push({
        id: `seed-month-${entry.userId}`,
        userId: entry.userId,
        points: delta,
        reason: "Histórico inicial de la comunidad",
        sourceType: "goal",
        createdAt: at.toISOString(),
      });
    }
  }
  for (const [index, member] of COMMUNITY_MEMBERS.entries()) {
    if (movements.some((movement) => movement.userId === member.id)) continue;
    movements.push({
      id: `seed-member-${member.id}`,
      userId: member.id,
      points: 120 + (hash(member.id) % 400),
      reason: "Participación inicial en la comunidad",
      sourceType: "goal",
      createdAt: dateOffset(-(index + 3)),
    });
  }
  return movements;
}

function initialActivity(): CommunityActivity[] {
  const types: CommunityActivityType[] = ["challenge_completed", "achievement", "goal"];
  return ACTIVITY.map((item, index) => ({
    ...item,
    type: types[index % types.length],
    createdAt: dateOffset(-(index + 1)),
    visible: true,
  }));
}

function initialState(): CommunityState {
  const challenges = initialChallenges();
  const achievements = initialAchievements();
  const participations = initialParticipations(challenges);
  return {
    challenges: challenges.map((challenge) => ({
      ...challenge,
      participants: Object.keys(participations[challenge.id] ?? {}).length,
    })),
    participations,
    achievements,
    unlockedBy: initialUnlocked(achievements),
    points: initialPoints(),
    activity: initialActivity(),
    moderation: [],
    rules: [
      {
        id: "rule-challenge",
        name: "Completar un reto",
        description: "Puntos al completar el objetivo de un reto.",
        event: "challenge_completed",
        points: 100,
        active: true,
      },
      {
        id: "rule-achievement",
        name: "Conseguir un logro",
        description: "Puntos al desbloquear un logro.",
        event: "achievement_unlocked",
        points: 50,
        active: true,
      },
      {
        id: "rule-weekly-goal",
        name: "Alcanzar el objetivo semanal",
        description: "Puntos al completar el objetivo semanal.",
        event: "weekly_goal",
        points: 25,
        active: true,
      },
    ],
    settings: {
      rankingsEnabled: true,
      activityEnabled: true,
      maxRankingUsers: 5,
      maxActivities: 3,
      streak: {
        activity: "Entrenamiento finalizado",
        completedDayRule: "Al menos una sesión finalizada",
        breakAfterDays: 1,
        countMultipleSessionsAsOneDay: true,
      },
    },
  };
}

function normalizeState(value: unknown): CommunityState {
  const fallback = initialState();
  if (!value || typeof value !== "object") return fallback;
  const raw = value as Partial<CommunityState>;
  if (!Array.isArray(raw.challenges) || !Array.isArray(raw.achievements)) return fallback;
  const challenges = raw.challenges.map((item, index) => {
    const source = item as Partial<CommunityChallenge>;
    const base = CHALLENGES.find((challenge) => challenge.id === source.id) ?? CHALLENGES[index % CHALLENGES.length];
    const difficulty = (source.difficulty ?? base.difficulty) as ChallengeDifficulty;
    return {
      ...base,
      ...source,
      icon: DIFFICULTY_ICON[difficulty] ?? Flame,
      shortDescription: source.shortDescription ?? source.description ?? base.description,
      fullDescription: source.fullDescription ?? source.description ?? base.description,
      unit:
        typeof source.unit === "string" && source.unit.trim()
          ? source.unit.trim()
          : "entrenamientos",
      period: source.period ?? "custom",
      points: typeof source.points === "number" ? source.points : DIFFICULTY_POINTS[difficulty],
      adminStatus: source.adminStatus ?? "active",
      featured: Boolean(source.featured),
      joinable: source.joinable !== false,
      participants: typeof source.participants === "number" ? source.participants : base.participants,
      image: typeof source.image === "string" ? source.image : undefined,
    } as CommunityChallenge;
  });
  const achievements = raw.achievements.map((item, index) => {
    const source = item as Partial<CommunityAchievement>;
    const base = ACHIEVEMENTS.find((achievement) => achievement.id === source.id) ?? ACHIEVEMENTS[index % ACHIEVEMENTS.length];
    return {
      ...base,
      ...source,
      icon: ACHIEVEMENT_ICON[source.id ?? ""] ?? Medal,
      category: source.category ?? "General",
      conditionType: source.conditionType ?? "Condición personalizada",
      conditionValue: source.conditionValue ?? 1,
      points: source.points ?? 50,
      active: source.active !== false,
    } as CommunityAchievement;
  });
  return {
    challenges,
    participations: raw.participations && typeof raw.participations === "object" ? raw.participations : fallback.participations,
    achievements,
    unlockedBy: raw.unlockedBy && typeof raw.unlockedBy === "object" ? raw.unlockedBy : initialUnlocked(achievements),
    points: Array.isArray(raw.points) ? raw.points : fallback.points,
    activity: Array.isArray(raw.activity) ? raw.activity : fallback.activity,
    moderation: Array.isArray(raw.moderation) ? raw.moderation : [],
    rules: Array.isArray(raw.rules) ? raw.rules : fallback.rules,
    settings: raw.settings && typeof raw.settings === "object"
      ? { ...fallback.settings, ...raw.settings, streak: { ...fallback.settings.streak, ...(raw.settings as CommunityVisibilitySettings).streak } }
      : fallback.settings,
  };
}

function read(): CommunityState {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw) as unknown) : initialState();
  } catch {
    return initialState();
  }
}

let state: CommunityState = read();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(): void {
  for (const listener of listeners) listener();
}

function participantCount(challengeId: string): number {
  return Object.keys(state.participations[challengeId] ?? {}).length;
}

export function resetCommunityStore(): void {
  state = initialState();
  persist();
  emit();
}

export function getCommunityChallenges(): CommunityChallenge[] {
  return state.challenges;
}

export function useCommunityChallenges(): CommunityChallenge[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getCommunityChallenges,
    getCommunityChallenges
  );
}

export function challengeAdminStatus(challenge: CommunityChallenge, today = toDateKey(new Date())): ChallengeAdminStatus {
  if (challenge.adminStatus === "disabled") return "disabled";
  if (challenge.adminStatus === "draft") return "draft";
  if (challenge.adminStatus === "finished") return "finished";
  if (challenge.startDate && challenge.startDate > today) return "scheduled";
  if (challenge.endDate && challenge.endDate < today) return "finished";
  return "active";
}

export function isChallengePublished(challenge: CommunityChallenge): boolean {
  return challengeAdminStatus(challenge) === "active";
}

export function challengePoints(challenge: CommunityChallenge): number {
  return challenge.points;
}

export function getChallengeParticipants(challengeId: string): Array<{ userId: string; name: string; initials: string; progress: number; completed: boolean; pointsAwarded: boolean }> {
  return Object.values(state.participations[challengeId] ?? {}).map((participation) => {
    const member = COMMUNITY_MEMBERS.find((item) => item.id === participation.userId);
    return {
      userId: participation.userId,
      name: member?.name ?? participation.userId,
      initials: member?.initials ?? participation.userId.slice(0, 2).toUpperCase(),
      progress: participation.progress,
      completed: participation.progress >= (state.challenges.find((challenge) => challenge.id === challengeId)?.goal ?? 1),
      pointsAwarded: participation.pointsAwarded,
    };
  });
}

export function getChallengeById(id: string): CommunityChallenge | undefined {
  return getCommunityChallenges().find((challenge) => challenge.id === id);
}

function addActivity(activity: Omit<CommunityActivity, "id" | "createdAt">): void {
  const entry: CommunityActivity = {
    ...activity,
    id: `activity-${Date.now()}-${state.activity.length}`,
    createdAt: new Date().toISOString(),
  };
  state = { ...state, activity: [entry, ...state.activity].slice(0, 100) };
}

function awardPoints(userId: string, points: number, reason: string, sourceType: PointMovement["sourceType"], sourceId: string): boolean {
  if (points === 0) return false;
  const duplicate = state.points.some(
    (movement) => movement.userId === userId && movement.sourceId === sourceId && movement.sourceType === sourceType
  );
  if (duplicate) return false;
  state = {
    ...state,
    points: [
      {
        id: `points-${Date.now()}-${state.points.length}`,
        userId,
        points,
        reason,
        sourceType,
        sourceId,
        createdAt: new Date().toISOString(),
      },
      ...state.points,
    ],
  };
  return true;
}

function rulePoints(event: PointRule["event"], fallback: number): number {
  const rule = state.rules.find((item) => item.event === event && item.active);
  return rule?.points ?? fallback;
}

function unlockChallengeAchievements(userId: string): void {
  const completedCount = Object.values(state.participations)
    .flatMap((challenge) => Object.values(challenge))
    .filter((participation) => participation.userId === userId)
    .filter((participation) => {
      const challenge = state.challenges.find((item) => item.id === participation.challengeId);
      return challenge ? participation.progress >= challenge.goal : false;
    }).length;
  for (const achievement of state.achievements) {
    if (!achievement.active || achievementUnlockedBy(achievement.id).includes(userId)) continue;
    if (achievement.conditionType.toLowerCase().includes("reto") && completedCount >= achievement.conditionValue) {
      unlockCommunityAchievement(achievement.id, userId);
    }
  }
}

function completeParticipation(challenge: CommunityChallenge, userId: string, participation: ChallengeParticipation): ChallengeParticipation {
  if (participation.progress < challenge.goal || participation.pointsAwarded) return participation;
  const award = rulePoints("challenge_completed", challenge.points);
  awardPoints(userId, award, `Reto completado: ${challenge.name}`, "challenge", challenge.id);
  const member = COMMUNITY_MEMBERS.find((item) => item.id === userId);
  addActivity({
    userId,
    name: member?.name ?? userId,
    initials: member?.initials ?? userId.slice(0, 2).toUpperCase(),
    text: `ha completado el reto ${challenge.name}`,
    time: "Ahora mismo",
    type: "challenge_completed",
    visible: true,
  });
  unlockChallengeAchievements(userId);
  return {
    ...participation,
    progress: challenge.goal,
    completedAt: new Date().toISOString(),
    pointsAwarded: true,
  };
}

export function joinCommunityChallenge(challengeId: string, userId = CURRENT_USER_ID): { ok: boolean; error?: string } {
  const challenge = state.challenges.find((item) => item.id === challengeId);
  if (!challenge) return { ok: false, error: "El reto no existe." };
  if (challengeAdminStatus(challenge) !== "active") return { ok: false, error: "El reto no está activo." };
  if (!challenge.joinable) return { ok: false, error: "Este reto no admite nuevas participaciones." };
  if (challenge.maxParticipants && participantCount(challengeId) >= challenge.maxParticipants) {
    return { ok: false, error: "El reto ha alcanzado el límite de participantes." };
  }
  const participant = state.participations[challengeId]?.[userId];
  if (participant) return { ok: true };
  const participation: ChallengeParticipation = {
    challengeId,
    userId,
    progress: 0,
    joinedAt: new Date().toISOString(),
    pointsAwarded: false,
  };
  state = {
    ...state,
    participations: {
      ...state.participations,
      [challengeId]: { ...(state.participations[challengeId] ?? {}), [userId]: participation },
    },
    challenges: state.challenges.map((item) =>
      item.id === challengeId
        ? {
            ...item,
            participants: Object.keys({ ...(state.participations[challengeId] ?? {}), [userId]: participation }).length,
            ...(userId === CURRENT_USER_ID ? { joined: true, progress: 0 } : {}),
          }
        : item
    ),
  };
  persist();
  emit();
  return { ok: true };
}

export function updateChallengeProgress(challengeId: string, userId: string, progress: number): void {
  const challenge = state.challenges.find((item) => item.id === challengeId);
  if (!challenge) return;
  const current = state.participations[challengeId]?.[userId];
  if (!current) return;
  const updated = completeParticipation(
    challenge,
    userId,
    { ...current, progress: Math.max(0, Math.min(challenge.goal, progress)) }
  );
  state = {
    ...state,
    participations: {
      ...state.participations,
      [challengeId]: { ...state.participations[challengeId], [userId]: updated },
    },
    challenges: state.challenges.map((item) =>
      item.id === challengeId && userId === CURRENT_USER_ID
        ? { ...item, progress: updated.progress, joined: true }
        : item
    ),
  };
  persist();
  emit();
}

export function saveCommunityChallenge(challenge: CommunityChallenge): void {
  const normalized = {
    ...challenge,
    unit: challenge.unit.trim() || "entrenamientos",
    participants: participantCount(challenge.id),
  };
  state = {
    ...state,
    challenges: state.challenges.some((item) => item.id === challenge.id)
      ? state.challenges.map((item) => (item.id === challenge.id ? normalized : item))
      : [...state.challenges, normalized],
  };
  persist();
  emit();
}

export function deleteCommunityChallenge(id: string): { ok: boolean; error?: string } {
  if (participantCount(id) > 0) {
    return { ok: false, error: "No se puede eliminar un reto con participantes registrados." };
  }
  state = { ...state, challenges: state.challenges.filter((challenge) => challenge.id !== id) };
  persist();
  emit();
  return { ok: true };
}

export function toggleChallengeFeatured(id: string): void {
  state = {
    ...state,
    challenges: state.challenges.map((challenge) =>
      challenge.id === id ? { ...challenge, featured: !challenge.featured } : challenge
    ),
  };
  persist();
  emit();
}

export function getCommunityAchievements(): CommunityAchievement[] {
  return state.achievements;
}

export function useCommunityAchievements(): CommunityAchievement[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getCommunityAchievements,
    getCommunityAchievements
  );
}

export function achievementUnlockedBy(id: string): string[] {
  return state.unlockedBy[id] ?? [];
}

export function saveCommunityAchievement(achievement: CommunityAchievement): void {
  state = {
    ...state,
    achievements: state.achievements.some((item) => item.id === achievement.id)
      ? state.achievements.map((item) => (item.id === achievement.id ? achievement : item))
      : [...state.achievements, achievement],
    unlockedBy: { ...state.unlockedBy, [achievement.id]: state.unlockedBy[achievement.id] ?? [] },
  };
  persist();
  emit();
}

export function deleteCommunityAchievement(id: string): { ok: boolean; error?: string } {
  if (achievementUnlockedBy(id).length > 0) {
    return { ok: false, error: "No se puede eliminar un logro que ya han conseguido usuarios." };
  }
  state = {
    ...state,
    achievements: state.achievements.filter((achievement) => achievement.id !== id),
    unlockedBy: Object.fromEntries(Object.entries(state.unlockedBy).filter(([key]) => key !== id)),
  };
  persist();
  emit();
  return { ok: true };
}

export function unlockCommunityAchievement(achievementId: string, userId = CURRENT_USER_ID): void {
  const achievement = state.achievements.find((item) => item.id === achievementId);
  if (!achievement || !achievement.active) return;
  const unlocked = state.unlockedBy[achievementId] ?? [];
  if (unlocked.includes(userId)) return;
  const member = COMMUNITY_MEMBERS.find((item) => item.id === userId);
  awardPoints(userId, rulePoints("achievement_unlocked", achievement.points), `Logro conseguido: ${achievement.name}`, "achievement", achievement.id);
  addActivity({
    userId,
    name: member?.name ?? userId,
    initials: member?.initials ?? userId.slice(0, 2).toUpperCase(),
    text: `ha conseguido el logro ${achievement.name}`,
    time: "Ahora mismo",
    type: "achievement",
    visible: true,
  });
  state = {
    ...state,
    unlockedBy: { ...state.unlockedBy, [achievementId]: [...unlocked, userId] },
  };
  persist();
  emit();
}

export function addCommunityPoints(userId: string, points: number, reason: string): boolean {
  const added = awardPoints(userId, points, reason, "goal", `event-${Date.now()}-${state.points.length}`);
  if (added) {
    persist();
    emit();
  }
  return added;
}

export function getPointMovements(): PointMovement[] {
  return state.points;
}

export function usePointMovements(): PointMovement[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPointMovements,
    getPointMovements
  );
}

export function getUserPoints(userId: string): number {
  return state.points.filter((movement) => movement.userId === userId).reduce((total, movement) => total + movement.points, 0);
}

export function getUserPeriodPoints(userId: string, period: "week" | "month"): number {
  const start = period === "week" ? startOfWeek() : startOfMonth();
  return state.points
    .filter((movement) => movement.userId === userId && new Date(movement.createdAt) >= start)
    .reduce((total, movement) => total + movement.points, 0);
}

export function getCommunityRanking(period: "week" | "month"): CommunityRankingEntry[] {
  const start = period === "week" ? startOfWeek() : startOfMonth();
  const points = new Map<string, number>();
  for (const movement of state.points) {
    if (new Date(movement.createdAt) >= start) {
      points.set(movement.userId, (points.get(movement.userId) ?? 0) + movement.points);
    }
  }
  return COMMUNITY_MEMBERS
    .map((member) => {
      const totalPoints = getUserPoints(member.id);
      const levelInfo = getLevelInfo(totalPoints);
      return {
        position: 0,
        userId: member.id,
        name: member.name,
        initials: member.initials,
        points: points.get(member.id) ?? 0,
        isCurrent: member.id === CURRENT_USER_ID,
        totalPoints,
        level: levelInfo.level,
        levelName: levelInfo.name,
      };
    })
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, state.settings.maxRankingUsers)
    .map((entry, index) => ({ ...entry, position: index + 1 }));
}

export function useCommunityRanking(period: "week" | "month"): CommunityRankingEntry[] {
  usePointMovements();
  return getCommunityRanking(period);
}

export function getCommunityActivity(): CommunityActivity[] {
  return state.activity;
}

export function useCommunityActivity(): CommunityActivity[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getCommunityActivity,
    getCommunityActivity
  );
}

export function getCommunityModeration(): ModerationEntry[] {
  return state.moderation;
}

export function useCommunityModeration(): ModerationEntry[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getCommunityModeration,
    getCommunityModeration
  );
}

export function setCommunityActivityVisibility(id: string, visible: boolean): void {
  const target = state.activity.find((item) => item.id === id);
  state = {
    ...state,
    activity: state.activity.map((item) => (item.id === id ? { ...item, visible } : item)),
    moderation: [
      {
        id: `moderation-${Date.now()}-${state.moderation.length}`,
        activityId: id,
        action: visible ? "restored" : "hidden",
        at: new Date().toISOString(),
        user: "Laura",
        activityText: target ? `${target.name} ${target.text}` : undefined,
        activityType: target?.type,
      },
      ...state.moderation,
    ],
  };
  persist();
  emit();
}

export function getCommunitySettings(): CommunityVisibilitySettings {
  return state.settings;
}

export function useCommunitySettings(): CommunityVisibilitySettings {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getCommunitySettings,
    getCommunitySettings
  );
}

export function saveCommunitySettings(settings: CommunityVisibilitySettings): void {
  state = { ...state, settings };
  persist();
  emit();
}

export function getPointRules(): PointRule[] {
  return state.rules;
}

export function usePointRules(): PointRule[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getPointRules,
    getPointRules
  );
}

export function savePointRule(rule: PointRule): void {
  state = {
    ...state,
    rules: state.rules.some((item) => item.id === rule.id)
      ? state.rules.map((item) => (item.id === rule.id ? rule : item))
      : [...state.rules, rule],
  };
  persist();
  emit();
}

export function deletePointRule(id: string): void {
  state = { ...state, rules: state.rules.filter((rule) => rule.id !== id) };
  persist();
  emit();
}

export function getCommunitySummary() {
  const activeChallenges = getCommunityChallenges().filter((challenge) => challengeAdminStatus(challenge) === "active");
  const participants = new Set(
    Object.values(state.participations).flatMap((challenge) => Object.keys(challenge))
  );
  const completions = Object.values(state.participations)
    .flatMap((challenge) => Object.values(challenge))
    .filter((participation) => participation.progress >= (state.challenges.find((challenge) => challenge.id === participation.challengeId)?.goal ?? 1));
  const unlocked = Object.values(state.unlockedBy).flatMap((users) => users);
  const weekStart = startOfWeek();
  const activeThisWeek = new Set(
    state.points
      .filter((movement) => new Date(movement.createdAt) >= weekStart)
      .map((movement) => movement.userId)
  );
  return {
    members: participants.size,
    activeChallenges: activeChallenges.length,
    completions: completions.length,
    achievements: unlocked.length,
    points: state.points.reduce((total, movement) => total + movement.points, 0),
    activeThisWeek: activeThisWeek.size,
    featuredChallenges: [...activeChallenges]
      .sort((a, b) => participantCount(b.id) - participantCount(a.id))
      .slice(0, 3)
      .map((challenge) => ({
        challenge,
        participants: participantCount(challenge.id),
        completionPct: challenge.goal > 0
          ? Math.round(
              (Object.values(state.participations[challenge.id] ?? {}).filter((participation) => participation.progress >= challenge.goal).length /
                Math.max(1, participantCount(challenge.id))) *
                100
            )
          : 0,
      })),
    topUsers: getCommunityRanking("month").slice(0, 5),
  };
}

export { CURRENT_USER_ID };
