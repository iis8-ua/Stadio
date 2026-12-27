import { useSyncExternalStore } from "react";
import type { SportType } from "../../types";
import { clients } from "../../data/users";
import { findEmployeeById } from "../../data/employees";
import { addLocalDays, startOfLocalDay, toLocalDateKey } from "../../utils/date";
import {
  formatSportRating,
  getSportLevelById,
  getSportsLevels,
  type SportLevelConfig,
} from "./sportsLevels";
import { getSportsProfile } from "./sportsProfile";
import {
  getClientSexForRules,
  validateCategoryCompatibility,
} from "./sportsCategories";
import { hasMembershipAddon } from "../membership/membershipStore";

export type TournamentFormat = "individual" | "doubles";
export type TournamentStatus = "draft" | "published" | "closed" | "finished";

export interface TournamentCreator {
  role: "admin" | "trainer";
  employeeId?: string;
  name: string;
}

export interface Tournament {
  id: string;
  name: string;
  description?: string;
  sport: SportType;
  format: TournamentFormat;
  category: string;
  minLevelId: string;
  date: string;
  startTime: string;
  registrationDeadline: string;
  /** Plazas máximas: jugadores en individual o parejas en dobles. */
  maxParticipants: number;
  court?: string;
  status: TournamentStatus;
  createdBy: TournamentCreator;
  createdAt: string;
  updatedAt: string;
}

export interface TournamentRegistration {
  id: string;
  tournamentId: string;
  playerId: string;
  partnerId?: string;
  createdAt: string;
}

export interface TournamentInput {
  name: string;
  description?: string;
  sport: SportType;
  format: TournamentFormat;
  category: string;
  minLevelId: string;
  date: string;
  startTime: string;
  registrationDeadline: string;
  maxParticipants: number;
  court?: string;
  status?: TournamentStatus;
}

export interface TournamentBracketSet {
  a: number;
  b: number;
}

export type TournamentMatchStatus = "pending" | "ready" | "finished" | "bye";

export interface TournamentMatch {
  id: string;
  tournamentId: string;
  round: number;
  matchIndex: number;
  homeRegistrationId?: string;
  awayRegistrationId?: string;
  sets?: TournamentBracketSet[];
  winnerRegistrationId?: string;
  status: TournamentMatchStatus;
  nextMatchId?: string;
  nextSlot?: "home" | "away";
}

export interface TournamentActor {
  role: "admin" | "trainer";
  employeeId?: string;
}

interface TournamentsState {
  tournaments: Tournament[];
  registrations: TournamentRegistration[];
  matches: TournamentMatch[];
}

const STORAGE_KEY = "stadio.tournaments.v1";
const FORMATS: TournamentFormat[] = ["individual", "doubles"];
const STATUSES: TournamentStatus[] = ["draft", "published", "closed", "finished"];
const SPORTS: SportType[] = ["padel", "tennis"];

export const TOURNAMENT_FORMAT_LABELS: Record<TournamentFormat, string> = {
  individual: "Individual",
  doubles: "Dobles",
};

export const TOURNAMENT_STATUS_LABELS: Record<TournamentStatus, string> = {
  draft: "Borrador",
  published: "Publicado",
  closed: "Inscripciones cerradas",
  finished: "Finalizado",
};

export type TournamentDateStatus =
  | "draft"
  | "open"
  | "full"
  | "deadline_passed"
  | "closed"
  | "finished";

export const TOURNAMENT_DATE_STATUS_LABELS: Record<TournamentDateStatus, string> = {
  draft: "Borrador",
  open: "Inscripciones abiertas",
  full: "Completo",
  deadline_passed: "Plazo finalizado",
  closed: "Inscripciones cerradas",
  finished: "Finalizado",
};

function futureDate(days: number): string {
  return toLocalDateKey(addLocalDays(startOfLocalDay(new Date()), days));
}

function seedMinLevelId(sport: SportType, preferredId: string): string {
  const levels = getSportsLevels(sport);
  return levels.find((level) => level.id === preferredId)?.id ?? levels[0]?.id ?? preferredId;
}

function buildSeeds(): TournamentsState {
  const now = new Date().toISOString();
  const tournaments: Tournament[] = [
    {
      id: "tournament-seed-padel",
      name: "Torneo de Pádel de Invierno",
      description: "Torneo individual para jugadores de nivel intermedio en adelante.",
      sport: "padel",
      format: "individual",
      category: "Masculino",
      minLevelId: seedMinLevelId("padel", "padel-intermedio-iniciacion"),
      date: futureDate(12),
      startTime: "10:00",
      registrationDeadline: futureDate(8),
      maxParticipants: 16,
      court: "Pádel 1",
      status: "published",
      createdBy: { role: "admin", name: "Administración" },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "tournament-seed-tennis",
      name: "Torneo de Tenis Dobles",
      description: "Torneo de dobles para socios de tenis.",
      sport: "tennis",
      format: "doubles",
      category: "Adultos",
      minLevelId: seedMinLevelId("tennis", "tennis-iniciacion"),
      date: futureDate(15),
      startTime: "10:00",
      registrationDeadline: futureDate(10),
      maxParticipants: 8,
      court: "Tenis",
      status: "published",
      createdBy: { role: "admin", name: "Administración" },
      createdAt: now,
      updatedAt: now,
    },
  ];
  return {
    tournaments,
    registrations: [
      {
        id: "tournament-reg-seed-c5",
        tournamentId: "tournament-seed-padel",
        playerId: "c5",
        createdAt: now,
      },
    ],
    matches: [],
  };
}

function emptyState(): TournamentsState {
  return { tournaments: [], registrations: [], matches: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeTournament(value: unknown): Tournament | null {
  if (!isRecord(value)) return null;
  const sport = value.sport;
  const format = value.format;
  const status = value.status;
  if (
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    (sport !== "padel" && sport !== "tennis") ||
    !FORMATS.includes(format as TournamentFormat) ||
    !STATUSES.includes(status as TournamentStatus) ||
    typeof value.category !== "string" ||
    typeof value.minLevelId !== "string" ||
    typeof value.date !== "string" ||
    typeof value.startTime !== "string" ||
    typeof value.registrationDeadline !== "string" ||
    typeof value.maxParticipants !== "number" ||
    !isRecord(value.createdBy)
  ) {
    return null;
  }
  const createdByRole = value.createdBy.role === "trainer" ? "trainer" : "admin";
  const createdByName =
    typeof value.createdBy.name === "string" ? value.createdBy.name : "Administración";
  return {
    id: value.id,
    name: value.name,
    ...(typeof value.description === "string" && value.description
      ? { description: value.description }
      : {}),
    sport,
    format: format as TournamentFormat,
    category: value.category,
    minLevelId: value.minLevelId,
    date: value.date,
    startTime: value.startTime,
    registrationDeadline: value.registrationDeadline,
    maxParticipants: Math.max(1, Math.round(value.maxParticipants)),
    ...(typeof value.court === "string" && value.court.trim()
      ? { court: value.court.trim() }
      : {}),
    status: status as TournamentStatus,
    createdBy: {
      role: createdByRole,
      ...(typeof value.createdBy.employeeId === "string"
        ? { employeeId: value.createdBy.employeeId }
        : {}),
      name: createdByName,
    },
    createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
  };
}

function normalizeRegistration(value: unknown): TournamentRegistration | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== "string" ||
    typeof value.tournamentId !== "string" ||
    typeof value.playerId !== "string" ||
    typeof value.createdAt !== "string"
  ) {
    return null;
  }
  if (value.partnerId !== undefined && typeof value.partnerId !== "string") {
    return null;
  }
  return {
    id: value.id,
    tournamentId: value.tournamentId,
    playerId: value.playerId,
    ...(typeof value.partnerId === "string" && value.partnerId
      ? { partnerId: value.partnerId }
      : {}),
    createdAt: value.createdAt,
  };
}

function normalizeMatch(value: unknown): TournamentMatch | null {
  if (!isRecord(value)) return null;
  const status = value.status;
  if (
    typeof value.id !== "string" ||
    typeof value.tournamentId !== "string" ||
    typeof value.round !== "number" ||
    typeof value.matchIndex !== "number" ||
    (status !== "pending" &&
      status !== "ready" &&
      status !== "finished" &&
      status !== "bye")
  ) {
    return null;
  }
  const sets =
    Array.isArray(value.sets)
      ? value.sets.filter(isRecord).flatMap((rawSet) => {
          if (
            typeof rawSet.a !== "number" ||
            typeof rawSet.b !== "number" ||
            !Number.isFinite(rawSet.a) ||
            !Number.isFinite(rawSet.b)
          ) {
            return [];
          }
          return [{ a: rawSet.a, b: rawSet.b }];
        })
      : undefined;
  return {
    id: value.id,
    tournamentId: value.tournamentId,
    round: Math.max(0, Math.round(value.round)),
    matchIndex: Math.max(0, Math.round(value.matchIndex)),
    ...(typeof value.homeRegistrationId === "string"
      ? { homeRegistrationId: value.homeRegistrationId }
      : {}),
    ...(typeof value.awayRegistrationId === "string"
      ? { awayRegistrationId: value.awayRegistrationId }
      : {}),
    ...(sets && sets.length > 0 ? { sets } : {}),
    ...(typeof value.winnerRegistrationId === "string"
      ? { winnerRegistrationId: value.winnerRegistrationId }
      : {}),
    status: status as TournamentMatchStatus,
    ...(typeof value.nextMatchId === "string"
      ? { nextMatchId: value.nextMatchId }
      : {}),
    ...(value.nextSlot === "home" || value.nextSlot === "away"
      ? { nextSlot: value.nextSlot }
      : {}),
  };
}

function read(): TournamentsState {
  if (typeof window === "undefined") return buildSeeds();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeeds();
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return buildSeeds();
    const tournaments = Array.isArray(parsed.tournaments)
      ? parsed.tournaments
          .map(normalizeTournament)
          .filter((item): item is Tournament => item !== null)
      : [];
    const registrations = Array.isArray(parsed.registrations)
      ? parsed.registrations
          .map(normalizeRegistration)
          .filter((item): item is TournamentRegistration => item !== null)
      : [];
    const matches = Array.isArray(parsed.matches)
      ? parsed.matches
          .map(normalizeMatch)
          .filter((item): item is TournamentMatch => item !== null)
      : [];
    return { tournaments, registrations, matches };
  } catch {
    return buildSeeds();
  }
}

let state: TournamentsState = read();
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
  listeners.forEach((listener) => listener());
}

function commit(next: TournamentsState): void {
  state = next;
  persist();
  emit();
}

export function subscribeTournaments(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTournamentsState(): TournamentsState {
  return state;
}

export function useTournamentsState(): TournamentsState {
  return useSyncExternalStore(
    subscribeTournaments,
    getTournamentsState,
    getTournamentsState
  );
}

export function getTournaments(): Tournament[] {
  return state.tournaments;
}

export function getTournamentById(id: string): Tournament | undefined {
  return state.tournaments.find((tournament) => tournament.id === id);
}

export function getTournamentRegistrations(
  tournamentId: string,
  registrations: TournamentRegistration[] = state.registrations
): TournamentRegistration[] {
  return registrations.filter(
    (registration) => registration.tournamentId === tournamentId
  );
}

export function getTournamentMatches(
  tournamentId: string,
  matches: TournamentMatch[] = state.matches
): TournamentMatch[] {
  return matches
    .filter((match) => match.tournamentId === tournamentId)
    .sort((a, b) => a.round - b.round || a.matchIndex - b.matchIndex);
}

export function hasTournamentBracket(
  tournamentId: string,
  matches: TournamentMatch[] = state.matches
): boolean {
  return matches.some((match) => match.tournamentId === tournamentId);
}

export function canManageTournamentResults(
  tournament: Tournament,
  actor: TournamentActor
): boolean {
  if (actor.role === "admin") return true;
  if (actor.role !== "trainer" || !actor.employeeId) return false;
  const employee = findEmployeeById(actor.employeeId);
  return Boolean(
    employee &&
      employee.status === "Activo" &&
      employee.roles.includes("sports_monitor") &&
      employee.sports?.includes(tournament.sport)
  );
}

export function getRoundLabel(round: number, totalRounds: number): string {
  const remaining = totalRounds - 1 - round;
  if (remaining === 0) return "Final";
  if (remaining === 1) return "Semifinal";
  if (remaining === 2) return "Cuartos de final";
  if (remaining === 3) return "Octavos de final";
  return `Ronda ${round + 1}`;
}

export function getTournamentChampionRegistrationId(
  tournamentId: string,
  matches: TournamentMatch[] = state.matches
): string | undefined {
  const tournamentMatches = getTournamentMatches(tournamentId, matches);
  if (tournamentMatches.length === 0) return undefined;
  const maxRound = Math.max(...tournamentMatches.map((match) => match.round));
  const finalMatch = tournamentMatches.find(
    (match) => match.round === maxRound
  );
  return finalMatch?.status === "finished"
    ? finalMatch.winnerRegistrationId
    : undefined;
}

export function getTournamentMinLevel(
  tournament: Tournament
): SportLevelConfig | undefined {
  return getSportLevelById(tournament.sport, tournament.minLevelId);
}

export function getTournamentEntryCount(
  tournamentId: string,
  registrations: TournamentRegistration[] = state.registrations
): number {
  return getTournamentRegistrations(tournamentId, registrations).length;
}

export function getTournamentDateStatus(
  tournament: Tournament,
  registrations: TournamentRegistration[] = state.registrations,
  now: Date = new Date()
): TournamentDateStatus {
  if (tournament.status === "draft") return "draft";
  if (tournament.status === "finished") return "finished";
  if (tournament.status === "closed") return "closed";
  if (toLocalDateKey(now) > tournament.registrationDeadline) {
    return "deadline_passed";
  }
  if (getTournamentEntryCount(tournament.id, registrations) >= tournament.maxParticipants) {
    return "full";
  }
  return "open";
}

export type TournamentMutationResult =
  | { ok: true; tournament: Tournament }
  | { ok: false; error: string };

function validateInput(
  input: TournamentInput,
  existing?: Tournament
): string | null {
  const name = input.name.trim();
  if (name.length < 2) return "El nombre debe tener al menos 2 caracteres.";
  if (!SPORTS.includes(input.sport)) return "Selecciona un deporte válido.";
  if (!FORMATS.includes(input.format)) return "Selecciona un formato válido.";
  if (!input.category.trim()) return "Selecciona una categoría.";
  if (!getSportLevelById(input.sport, input.minLevelId)) {
    return "Selecciona un nivel mínimo válido para el deporte.";
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return "Indica una fecha válida para el torneo.";
  if (!/^\d{2}:\d{2}$/.test(input.startTime)) return "Indica una hora de inicio válida.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.registrationDeadline)) {
    return "Indica una fecha límite de inscripción válida.";
  }
  if (input.registrationDeadline > input.date) {
    return "La fecha límite no puede ser posterior a la fecha del torneo.";
  }
  if (!Number.isFinite(input.maxParticipants) || !Number.isInteger(input.maxParticipants) || input.maxParticipants < 1) {
    return "Las plazas máximas deben ser un número entero mayor que cero.";
  }
  if (existing) {
    const entries = getTournamentEntryCount(existing.id);
    if (input.maxParticipants < entries) {
      return `Las plazas no pueden ser menores que las inscripciones actuales (${entries}).`;
    }
  }
  const status = input.status ?? "published";
  if (!STATUSES.includes(status)) return "Selecciona un estado válido.";
  return null;
}

export function createTournament(
  input: TournamentInput,
  createdBy: TournamentCreator
): TournamentMutationResult {
  const error = validateInput(input);
  if (error) return { ok: false, error };
  const now = new Date().toISOString();
  const tournament: Tournament = {
    id: `tournament-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: input.name.trim(),
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    sport: input.sport,
    format: input.format,
    category: input.category.trim(),
    minLevelId: input.minLevelId,
    date: input.date,
    startTime: input.startTime,
    registrationDeadline: input.registrationDeadline,
    maxParticipants: input.maxParticipants,
    ...(input.court?.trim() ? { court: input.court.trim() } : {}),
    status: input.status ?? "published",
    createdBy,
    createdAt: now,
    updatedAt: now,
  };
  commit({ ...state, tournaments: [...state.tournaments, tournament] });
  return { ok: true, tournament };
}

export function updateTournament(
  id: string,
  input: TournamentInput
): TournamentMutationResult {
  const existing = getTournamentById(id);
  if (!existing) return { ok: false, error: "El torneo no existe." };
  const error = validateInput(input, existing);
  if (error) return { ok: false, error };
  if (hasTournamentBracket(existing.id)) {
    const locked =
      input.sport !== existing.sport ||
      input.format !== existing.format ||
      input.category.trim() !== existing.category ||
      input.minLevelId !== existing.minLevelId ||
      input.maxParticipants !== existing.maxParticipants;
    if (locked) {
      return {
        ok: false,
        error:
          "No se puede cambiar deporte, formato, categoría, nivel mínimo o plazas con el cuadro generado.",
      };
    }
  }
  const updated: Tournament = {
    ...existing,
    name: input.name.trim(),
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    sport: input.sport,
    format: input.format,
    category: input.category.trim(),
    minLevelId: input.minLevelId,
    date: input.date,
    startTime: input.startTime,
    registrationDeadline: input.registrationDeadline,
    maxParticipants: input.maxParticipants,
    ...(input.court?.trim() ? { court: input.court.trim() } : {}),
    status: input.status ?? existing.status,
    updatedAt: new Date().toISOString(),
  };
  if (!updated.description) delete updated.description;
  if (!updated.court) delete updated.court;
  commit({
    ...state,
    tournaments: state.tournaments.map((item) =>
      item.id === id ? updated : item
    ),
  });
  return { ok: true, tournament: updated };
}

export function setTournamentStatus(id: string, status: TournamentStatus): void {
  if (!STATUSES.includes(status)) return;
  const existing = getTournamentById(id);
  if (!existing) return;
  commit({
    ...state,
    tournaments: state.tournaments.map((item) =>
      item.id === id
        ? { ...item, status, updatedAt: new Date().toISOString() }
        : item
    ),
  });
}

export function deleteTournament(id: string): { ok: true } | { ok: false; error: string } {
  const existing = getTournamentById(id);
  if (!existing) return { ok: false, error: "El torneo no existe." };
  if (getTournamentEntryCount(id) > 0) {
    return { ok: false, error: "No se puede eliminar un torneo con inscripciones." };
  }
  commit({
    ...state,
    tournaments: state.tournaments.filter((item) => item.id !== id),
  });
  return { ok: true };
}

export type EligibilityResult = { ok: true } | { ok: false; message: string };

function validatePlayerForTournament(
  tournament: Tournament,
  clientId: string,
  registrations: TournamentRegistration[],
  partner: boolean
): EligibilityResult {
  const prefix = partner ? "Tu pareja: " : "";
  const client = clients.find((item) => item.id === clientId);
  if (!client || client.status !== "active") {
    return { ok: false, message: `${prefix}cliente no disponible o inactivo.` };
  }
  if (!hasMembershipAddon(clientId, tournament.sport)) {
    const addonLabel = tournament.sport === "padel" ? "Pádel" : "Tenis";
    return {
      ok: false,
      message: partner
        ? `tu pareja necesita el complemento de ${addonLabel} en su tipo de socio.`
        : `Necesitas el complemento de ${addonLabel} en tu tipo de socio para inscribirte.`,
    };
  }
  const already = registrations.some(
    (registration) =>
      registration.tournamentId === tournament.id &&
      (registration.playerId === clientId || registration.partnerId === clientId)
  );
  if (already) {
    return {
      ok: false,
      message: partner
        ? "tu pareja ya está inscrita en este torneo."
        : "Ya estás inscrito en este torneo.",
    };
  }
  const sex = getClientSexForRules(clientId);
  const categoryCheck = validateCategoryCompatibility(tournament.category, sex);
  if (!categoryCheck.ok) {
    return {
      ok: false,
      message: partner ? `tu pareja no cumple la categoría. ${categoryCheck.message}` : categoryCheck.message,
    };
  }
  const profile = getSportsProfile(clientId, tournament.sport);
  if (!profile.questionnaireDone) {
    return {
      ok: false,
      message: partner
        ? "tu pareja debe completar el cuestionario de nivel."
        : "Completa el cuestionario de tu nivel deportivo para inscribirte.",
    };
  }
  const minLevel = getTournamentMinLevel(tournament);
  if (!minLevel || !minLevel.active) {
    return { ok: false, message: "El nivel mínimo del torneo no está configurado." };
  }
  if (profile.rating + 0.0001 < minLevel.minRating) {
    const levelText = `${formatSportRating(profile.rating)}`;
    const needed = `${minLevel.name} (${formatSportRating(minLevel.minRating)}–${formatSportRating(minLevel.maxRating)})`;
    return {
      ok: false,
      message: partner
        ? `su nivel ${levelText} no alcanza el mínimo ${needed}.`
        : `Tu nivel ${levelText} no alcanza el nivel mínimo ${needed}.`,
    };
  }
  return { ok: true };
}

export function canRegisterForTournament(input: {
  tournamentId: string;
  playerId: string;
  partnerId?: string;
  now?: Date;
}): EligibilityResult {
  const tournament = getTournamentById(input.tournamentId);
  if (!tournament) return { ok: false, message: "El torneo no existe." };
  if (hasTournamentBracket(tournament.id)) {
    return {
      ok: false,
      message: "El cuadro del torneo ya está generado; no se admiten más inscripciones.",
    };
  }
  const now = input.now ?? new Date();
  if (tournament.status !== "published") {
    return {
      ok: false,
      message:
        tournament.status === "draft"
          ? "El torneo todavía no está publicado."
          : "El torneo no admite inscripciones en este momento.",
    };
  }
  if (toLocalDateKey(now) > tournament.registrationDeadline) {
    return { ok: false, message: "El plazo de inscripción ha finalizado." };
  }
  const playerCheck = validatePlayerForTournament(
    tournament,
    input.playerId,
    state.registrations,
    false
  );
  if (!playerCheck.ok) return playerCheck;

  if (tournament.format === "doubles") {
    if (!input.partnerId) {
      return { ok: false, message: "Selecciona una pareja para el torneo de dobles." };
    }
    if (input.partnerId === input.playerId) {
      return { ok: false, message: "La pareja debe ser una persona distinta." };
    }
    const partnerCheck = validatePlayerForTournament(
      tournament,
      input.partnerId,
      state.registrations,
      true
    );
    if (!partnerCheck.ok) return partnerCheck;
  }
  if (getTournamentEntryCount(tournament.id) >= tournament.maxParticipants) {
    return { ok: false, message: "No quedan plazas disponibles." };
  }
  return { ok: true };
}

export type TournamentRegistrationResult =
  | { ok: true; registration: TournamentRegistration }
  | { ok: false; message: string };

export function registerForTournament(input: {
  tournamentId: string;
  playerId: string;
  partnerId?: string;
  now?: Date;
}): TournamentRegistrationResult {
  const check = canRegisterForTournament(input);
  if (!check.ok) return { ok: false, message: check.message };
  const tournament = getTournamentById(input.tournamentId);
  if (!tournament) return { ok: false, message: "El torneo no existe." };
  const registration: TournamentRegistration = {
    id: `tournament-reg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tournamentId: input.tournamentId,
    playerId: input.playerId,
    ...(tournament.format === "doubles" && input.partnerId
      ? { partnerId: input.partnerId }
      : {}),
    createdAt: new Date().toISOString(),
  };
  commit({
    ...state,
    registrations: [...state.registrations, registration],
  });
  return { ok: true, registration };
}

export function cancelTournamentRegistration(
  registrationId: string,
  now: Date = new Date()
): { ok: true } | { ok: false; message: string } {
  const registration = state.registrations.find((item) => item.id === registrationId);
  if (!registration) return { ok: false, message: "La inscripción no existe." };
  const tournament = getTournamentById(registration.tournamentId);
  if (!tournament) return { ok: false, message: "El torneo no existe." };
  if (hasTournamentBracket(tournament.id)) {
    return {
      ok: false,
      message: "No puedes cancelar la inscripción: el cuadro ya está generado.",
    };
  }
  if (toLocalDateKey(now) > tournament.registrationDeadline) {
    return { ok: false, message: "El plazo para cancelar la inscripción ha finalizado." };
  }
  commit({
    ...state,
    registrations: state.registrations.filter((item) => item.id !== registrationId),
  });
  return { ok: true };
}

export function removeTournamentRegistration(
  registrationId: string
): { ok: true } | { ok: false; message: string } {
  const registration = state.registrations.find((item) => item.id === registrationId);
  if (!registration) {
    return { ok: false, message: "La inscripción no existe." };
  }
  if (hasTournamentBracket(registration.tournamentId)) {
    return {
      ok: false,
      message: "No se pueden retirar inscripciones con el cuadro generado.",
    };
  }
  commit({
    ...state,
    registrations: state.registrations.filter((item) => item.id !== registrationId),
  });
  return { ok: true };
}

function classifyTournamentRound(
  matches: TournamentMatch[],
  tournamentId: string,
  round: number
): void {
  const previous = matches
    .filter((match) => match.tournamentId === tournamentId && match.round === round - 1)
    .sort((a, b) => a.matchIndex - b.matchIndex);
  const current = matches
    .filter((match) => match.tournamentId === tournamentId && match.round === round)
    .sort((a, b) => a.matchIndex - b.matchIndex);

  const resolvedEmpty = (feeder?: TournamentMatch) =>
    !feeder || (feeder.status === "bye" && !feeder.winnerRegistrationId);

  current.forEach((match, index) => {
    const homeFeeder = previous[index * 2];
    const awayFeeder = previous[index * 2 + 1];
    const homeSlot = match.homeRegistrationId;
    const awaySlot = match.awayRegistrationId;

    if (homeSlot && awaySlot) {
      match.status = "ready";
      match.winnerRegistrationId = undefined;
    } else if (homeSlot && !awaySlot) {
      if (resolvedEmpty(awayFeeder)) {
        match.status = "bye";
        match.winnerRegistrationId = homeSlot;
      } else {
        match.status = "pending";
        match.winnerRegistrationId = undefined;
      }
    } else if (!homeSlot && awaySlot) {
      if (resolvedEmpty(homeFeeder)) {
        match.status = "bye";
        match.winnerRegistrationId = awaySlot;
      } else {
        match.status = "pending";
        match.winnerRegistrationId = undefined;
      }
    } else if (resolvedEmpty(homeFeeder) && resolvedEmpty(awayFeeder)) {
      match.status = "bye";
      match.winnerRegistrationId = undefined;
    } else {
      match.status = "pending";
      match.winnerRegistrationId = undefined;
    }
  });
}

function propagateAndClassifyTournament(
  matches: TournamentMatch[],
  tournamentId: string,
  startRound: number,
  totalRounds: number
): void {
  for (let round = startRound; round < totalRounds - 1; round += 1) {
    const current = matches
      .filter((match) => match.tournamentId === tournamentId && match.round === round)
      .sort((a, b) => a.matchIndex - b.matchIndex);
    for (const match of current) {
      if (!match.winnerRegistrationId || !match.nextMatchId) continue;
      const next = matches.find((item) => item.id === match.nextMatchId);
      if (!next) continue;
      if (match.nextSlot === "home") next.homeRegistrationId = match.winnerRegistrationId;
      else next.awayRegistrationId = match.winnerRegistrationId;
    }
    classifyTournamentRound(matches, tournamentId, round + 1);
  }
}

export type GenerateBracketResult =
  | { ok: true; matches: TournamentMatch[] }
  | { ok: false; error: string };

export function generateTournamentBracket(
  tournamentId: string,
  actor: TournamentActor,
  options?: { shuffle?: boolean }
): GenerateBracketResult {
  const tournament = getTournamentById(tournamentId);
  if (!tournament) return { ok: false, error: "El torneo no existe." };
  if (!canManageTournamentResults(tournament, actor)) {
    return {
      ok: false,
      error: "No tienes permisos para gestionar el cuadro de este torneo.",
    };
  }
  if (tournament.status === "draft") {
    return { ok: false, error: "Publica el torneo antes de generar el cuadro." };
  }
  if (tournament.status === "finished") {
    return { ok: false, error: "El torneo ya ha finalizado." };
  }
  const entries = [...getTournamentRegistrations(tournamentId)];
  if (entries.length < 2) {
    return { ok: false, error: "Se necesitan al menos 2 inscripciones para generar el cuadro." };
  }
  if (options?.shuffle !== false) {
    for (let index = entries.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [entries[index], entries[swap]] = [entries[swap], entries[index]];
    }
  }

  let size = 1;
  while (size < entries.length) size *= 2;
  const totalRounds = Math.log2(size);
  const newMatches: TournamentMatch[] = [];

  for (let round = 0; round < totalRounds; round += 1) {
    const matchCount = size / 2 ** (round + 1);
    for (let matchIndex = 0; matchIndex < matchCount; matchIndex += 1) {
      const id = `match-${tournamentId}-r${round}-m${matchIndex}`;
      const isLastRound = round === totalRounds - 1;
      newMatches.push({
        id,
        tournamentId,
        round,
        matchIndex,
        status: "pending",
        ...(isLastRound
          ? {}
          : {
              nextMatchId: `match-${tournamentId}-r${round + 1}-m${Math.floor(
                matchIndex / 2
              )}`,
              nextSlot: matchIndex % 2 === 0 ? ("home" as const) : ("away" as const),
            }),
      });
    }
  }

  const firstRound = newMatches
    .filter((match) => match.round === 0)
    .sort((a, b) => a.matchIndex - b.matchIndex);
  firstRound.forEach((match, index) => {
    const home = entries[index * 2]?.id;
    const away = entries[index * 2 + 1]?.id;
    if (home) match.homeRegistrationId = home;
    if (away) match.awayRegistrationId = away;
    if (home && away) match.status = "ready";
    else if (home || away) {
      match.status = "bye";
      match.winnerRegistrationId = home ?? away;
    } else {
      match.status = "bye";
    }
  });
  propagateAndClassifyTournament(newMatches, tournamentId, 0, totalRounds);

  const now = new Date().toISOString();
  commit({
    ...state,
    tournaments: state.tournaments.map((item) =>
      item.id === tournamentId
        ? { ...item, status: "closed", updatedAt: now }
        : item
    ),
    matches: [
      ...state.matches.filter((match) => match.tournamentId !== tournamentId),
      ...newMatches,
    ],
  });
  return { ok: true, matches: newMatches };
}

export type RecordTournamentResult =
  | {
      ok: true;
      match: TournamentMatch;
      winnerRegistrationId: string;
      resetDownstream: boolean;
    }
  | { ok: false; message: string };

function validateBracketSets(
  sets: TournamentBracketSet[]
): { ok: true; winner: "home" | "away" } | { ok: false; message: string } {
  if (!Array.isArray(sets) || sets.length < 1 || sets.length > 3) {
    return { ok: false, message: "Introduce entre 1 y 3 sets." };
  }
  let homeSets = 0;
  let awaySets = 0;
  for (const set of sets) {
    if (
      !Number.isInteger(set.a) ||
      !Number.isInteger(set.b) ||
      set.a < 0 ||
      set.b < 0 ||
      set.a > 7 ||
      set.b > 7 ||
      set.a === set.b
    ) {
      return {
        ok: false,
        message: "Cada set debe tener juegos válidos (0–7) y sin empate.",
      };
    }
    if (set.a > set.b) homeSets += 1;
    else awaySets += 1;
  }
  if (homeSets === awaySets) {
    return { ok: false, message: "El marcador debe tener un ganador claro." };
  }
  return { ok: true, winner: homeSets > awaySets ? "home" : "away" };
}

export function recordTournamentMatchResult(input: {
  matchId: string;
  sets: TournamentBracketSet[];
  actor: TournamentActor;
}): RecordTournamentResult {
  const match = state.matches.find((item) => item.id === input.matchId);
  if (!match) return { ok: false, message: "El partido no existe." };
  const tournament = getTournamentById(match.tournamentId);
  if (!tournament) return { ok: false, message: "El torneo no existe." };
  if (!canManageTournamentResults(tournament, input.actor)) {
    return {
      ok: false,
      message: "No tienes permisos para registrar resultados de este torneo.",
    };
  }
  if (!match.homeRegistrationId || !match.awayRegistrationId) {
    return {
      ok: false,
      message: "El partido todavía no tiene ambos participantes.",
    };
  }
  if (match.status === "bye" || match.status === "pending") {
    return { ok: false, message: "El partido todavía no está listo para jugarse." };
  }
  const validation = validateBracketSets(input.sets);
  if (!validation.ok) return { ok: false, message: validation.message };

  const winnerRegistrationId =
    validation.winner === "home"
      ? match.homeRegistrationId
      : match.awayRegistrationId;
  const oldWinner = match.winnerRegistrationId;
  const winnerChanged = oldWinner !== winnerRegistrationId;
  const savedSets = input.sets.map((set) => ({ a: set.a, b: set.b }));

  let nextMatches = state.matches.map((item) =>
    item.id === match.id
      ? {
          ...item,
          sets: savedSets,
          winnerRegistrationId,
          status: "finished" as const,
        }
      : item
  );

  const hadDownstream = state.matches.some(
    (item) =>
      item.tournamentId === match.tournamentId &&
      item.round > match.round &&
      (Boolean(item.winnerRegistrationId) ||
        Boolean(item.sets) ||
        item.status === "ready")
  );

  if (winnerChanged) {
    nextMatches = nextMatches.map((item) => {
      if (
        item.tournamentId !== match.tournamentId ||
        item.round <= match.round
      ) {
        return item;
      }
      return {
        ...item,
        homeRegistrationId: undefined,
        awayRegistrationId: undefined,
        sets: undefined,
        winnerRegistrationId: undefined,
        status: "pending" as const,
      };
    });
    const tournamentMatches = nextMatches.filter(
      (item) => item.tournamentId === match.tournamentId
    );
    const totalRounds =
      Math.max(...tournamentMatches.map((item) => item.round)) + 1;
    propagateAndClassifyTournament(
      nextMatches,
      match.tournamentId,
      match.round,
      totalRounds
    );
  }

  const updatedMatch = nextMatches.find((item) => item.id === match.id)!;
  const updatedTournamentMatches = nextMatches.filter(
    (item) => item.tournamentId === match.tournamentId
  );
  const maxRound = Math.max(...updatedTournamentMatches.map((item) => item.round));
  const finalMatch = updatedTournamentMatches.find(
    (item) => item.round === maxRound
  );
  const finished = finalMatch?.status === "finished";
  const now = new Date().toISOString();

  commit({
    ...state,
    matches: nextMatches,
    tournaments: state.tournaments.map((item) =>
      item.id === tournament.id
        ? {
            ...item,
            status: finished
              ? "finished"
              : item.status === "finished"
                ? "closed"
                : item.status,
            updatedAt: now,
          }
        : item
    ),
  });

  return {
    ok: true,
    match: updatedMatch,
    winnerRegistrationId,
    resetDownstream: winnerChanged && hadDownstream,
  };
}

/** Restablece el store vacío en pruebas. */
export function resetTournaments(): void {
  commit(emptyState());
}
