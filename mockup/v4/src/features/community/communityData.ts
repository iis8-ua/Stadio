import type { LucideIcon } from "lucide-react";
import type { Client } from "../../types";
import {
  CalendarCheck,
  Dumbbell,
  Flame,
  Medal,
  Ribbon,
  ShieldCheck,
  Trophy,
  Zap,
} from "lucide-react";
import { getLevelInfo as getConfiguredLevelInfo } from "./communityLevels";

export type ChallengeStatus = "available" | "active" | "completed";
export type ChallengeDifficulty = "easy" | "medium" | "hard";

/** Etiqueta y puntos que otorga cada dificultad. */
export const DIFFICULTY_LABEL: Record<ChallengeDifficulty, string> = {
  easy: "Fácil",
  medium: "Media",
  hard: "Difícil",
};

export const DIFFICULTY_POINTS: Record<ChallengeDifficulty, number> = {
  easy: 50,
  medium: 100,
  hard: 200,
};

export interface Challenge {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  difficulty: ChallengeDifficulty;
  deadline: string;
  participants: number;
  goal: number;
  progress: number;
  joined: boolean;
  image?: string;
  unit?: string;
}

/** Puntos que otorga completar un reto según su dificultad. */
export function challengePoints(challenge: Challenge): number {
  return (challenge as Challenge & { points?: number }).points ?? DIFFICULTY_POINTS[challenge.difficulty];
}

/**
 * Nivel a partir de los puntos acumulados.
 * Cada nivel exige más puntos que el anterior: 250, 500, 750, 1000...
 */
export function getLevelInfo(points: number): { level: number; current: number; need: number; pct: number } {
  const info = getConfiguredLevelInfo(points);
  return { level: info.level, current: info.current, need: info.need, pct: info.pct };
}

export const CHALLENGES: Challenge[] = [
  {
    id: "ch1",
    name: "Constancia total",
    description: "Completa 12 entrenamientos durante el mes.",
    icon: CalendarCheck,
    difficulty: "hard",
    deadline: "Hasta el 31 de octubre",
    participants: 128,
    goal: 12,
    progress: 7,
    joined: true,
  },
  {
    id: "ch2",
    name: "Racha semanal",
    description: "Entrena al menos 3 días esta semana.",
    icon: Flame,
    difficulty: "easy",
    deadline: "Termina el domingo",
    participants: 214,
    goal: 3,
    progress: 3,
    joined: true,
  },
  {
    id: "ch3",
    name: "Reto de fuerza",
    description: "Completa 8 sesiones de fuerza.",
    icon: Dumbbell,
    difficulty: "medium",
    deadline: "Hasta el 15 de noviembre",
    participants: 96,
    goal: 8,
    progress: 0,
    joined: false,
  },
  {
    id: "ch4",
    name: "Mes imparable",
    description: "Registra 16 entrenamientos durante el mes.",
    icon: Zap,
    difficulty: "hard",
    deadline: "Hasta el 31 de octubre",
    participants: 74,
    goal: 16,
    progress: 0,
    joined: false,
  },
];

export function challengeStatus(challenge: Challenge): ChallengeStatus {
  if (!challenge.joined) return "available";
  return challenge.progress >= challenge.goal ? "completed" : "active";
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
  unlocked: boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "a1", name: "Primer entrenamiento", description: "Registra tu primera sesión.", icon: Dumbbell, unlocked: true },
  { id: "a2", name: "Constancia semanal", description: "Entrena 3 días en una misma semana.", icon: CalendarCheck, unlocked: true },
  { id: "a3", name: "Diez entrenamientos", description: "Completa 10 sesiones.", icon: Medal, unlocked: true },
  { id: "a4", name: "Primer reto completado", description: "Termina tu primer reto comunitario.", icon: Trophy, unlocked: true },
  { id: "a5", name: "Disciplina de acero", description: "Entrena 4 semanas seguidas sin fallar.", icon: ShieldCheck, unlocked: false },
  { id: "a6", name: "Mes imparable", description: "Completa 16 entrenamientos en un mes.", icon: Ribbon, unlocked: false },
];

export const FEATURED_ACHIEVEMENTS = 4;

export interface RankingEntry {
  position: number;
  userId: string;
  name: string;
  initials: string;
  points: number;
  isCurrent?: boolean;
}

export const RANKING_WEEKLY: RankingEntry[] = [
  { position: 1, userId: "laura", name: "Laura Gómez", initials: "LG", points: 980 },
  { position: 2, userId: "marta", name: "Marta Prieto", initials: "MP", points: 910 },
  { position: 3, userId: "sergio", name: "Sergio Ruiz", initials: "SR", points: 870 },
  { position: 4, userId: "israel", name: "Israel (tú)", initials: "IS", points: 820, isCurrent: true },
  { position: 5, userId: "nuria", name: "Nuria López", initials: "NL", points: 760 },
];

export const RANKING_MONTHLY: RankingEntry[] = [
  { position: 1, userId: "sergio", name: "Sergio Ruiz", initials: "SR", points: 3820 },
  { position: 2, userId: "israel", name: "Israel (tú)", initials: "IS", points: 3640, isCurrent: true },
  { position: 3, userId: "laura", name: "Laura Gómez", initials: "LG", points: 3510 },
  { position: 4, userId: "marta", name: "Marta Prieto", initials: "MP", points: 3290 },
  { position: 5, userId: "david", name: "David Molina", initials: "DM", points: 3010 },
];

export interface ActivityItem {
  id: string;
  userId: string;
  name: string;
  initials: string;
  text: string;
  time: string;
}

export const ACTIVITY: ActivityItem[] = [
  { id: "act1", userId: "alex", name: "Alex", initials: "AL", text: "ha completado el reto Constancia total", time: "Hace 12 min" },
  { id: "act2", userId: "maria", name: "María", initials: "MA", text: "ha conseguido el logro Disciplina de acero", time: "Hace 1 h" },
  { id: "act3", userId: "carlos", name: "Carlos", initials: "CA", text: "ha alcanzado su objetivo semanal", time: "Hace 3 h" },
];

interface CommunityMember {
  name: string;
  initials: string;
}

const MEMBERS: Record<string, CommunityMember> = {
  laura: { name: "Laura Gómez", initials: "LG" },
  marta: { name: "Marta Prieto", initials: "MP" },
  sergio: { name: "Sergio Ruiz", initials: "SR" },
  nuria: { name: "Nuria López", initials: "NL" },
  david: { name: "David Molina", initials: "DM" },
  alex: { name: "Alex", initials: "AL" },
  maria: { name: "María", initials: "MA" },
  carlos: { name: "Carlos", initials: "CA" },
  israel: { name: "Israel", initials: "IS" },
};

export interface CommunityMemberSummary {
  id: string;
  name: string;
  initials: string;
}

export const COMMUNITY_MEMBERS: CommunityMemberSummary[] = Object.entries(MEMBERS).map(
  ([id, member]) => ({ id, ...member })
);


export interface CommunityUser {
  id: string;
  name: string;
  initials: string;
  level: string;
  points: number;
  stats: { retosCompletados: number; logros: number; diasSeguidos: number; entrenamientos: number };
  unlockedAchievements: string[];
  activity: ActivityItem[];
}

function hash(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

function buildCommunityUser(
  id: string,
  member: CommunityMember,
  bonusPoints = 0
): CommunityUser {
  const h = hash(id);
  const rankingPoints = [...RANKING_WEEKLY, ...RANKING_MONTHLY]
    .filter((r) => r.userId === id)
    .reduce((max, r) => Math.max(max, r.points), 0);
  const points = rankingPoints || 300 + (h % 900) + bonusPoints;
  const unlocked = Math.min(ACHIEVEMENTS.length, 3 + (h % 4));
  const levelInfo = getConfiguredLevelInfo(points);
  return {
    id,
    ...member,
    level: `Nivel ${levelInfo.level} · ${levelInfo.name}`,
    points,
    stats: {
      retosCompletados: 1 + (h % 5),
      logros: unlocked,
      diasSeguidos: 2 + (h % 14),
      entrenamientos: 20 + (h % 60),
    },
    unlockedAchievements: ACHIEVEMENTS.slice(0, unlocked).map((a) => a.id),
    activity: ACTIVITY.filter((a) => a.userId === id),
  };
}

/** Perfil (de demostración) de un miembro de la comunidad a partir de su id. */
export function getCommunityUser(id: string): CommunityUser | undefined {
  const member = MEMBERS[id];
  return member ? buildCommunityUser(id, member) : undefined;
}

/**
 * Perfil de comunidad para cualquier cliente del gimnasio. Se usa en las
 * fichas administrativas para reutilizar el mismo diseño que el perfil público
 * de la comunidad. Los puntos/stats son datos de demostración deterministas.
 */
export function getCommunityUserForClient(client: Client): CommunityUser {
  const user = buildCommunityUser(
    client.id,
    { name: client.name, initials: client.initials },
    Math.round(client.progress * 20)
  );
  const levelInfo = getConfiguredLevelInfo(user.points);
  return {
    ...user,
    level: `Nivel ${levelInfo.level} · ${levelInfo.name}`,
  };
}
