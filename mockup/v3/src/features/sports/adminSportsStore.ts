import { useSyncExternalStore } from "react";
import type { SportSession, SportType } from "../../types";
import { SPORTS_CLASS_TEMPLATES, SPORT_INFO } from "./sportsConfig";
import { generateSessionsForWeek, getWeekStart } from "./sportsSchedule";
import { applyFacilityAssignments } from "./sportsFacilityAssignments";

export interface AdminSportActivity {
  id: string;
  sport: SportType;
  name: string;
  category: string;
  level: string;
  durationMinutes: number;
  capacity: number | null;
  active: boolean;
}

export interface AdminSportSession extends SportSession {
  cancelled?: boolean;
}

interface AdminSportsState {
  customActivities: AdminSportActivity[];
  activityOverrides: Record<string, Partial<AdminSportActivity>>;
  customSessions: SportSession[];
  sessionOverrides: Record<string, Partial<SportSession>>;
  cancelledSessions: string[];
}

const STORAGE_KEY = "stadio.adminSports.v1";

function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function activityId(sport: SportType, category: string, level: string, durationMinutes: number): string {
  return `${sport}-${slug(category)}-${slug(level)}-${durationMinutes}`;
}

function readState(): AdminSportsState {
  const empty: AdminSportsState = {
    customActivities: [],
    activityOverrides: {},
    customSessions: [],
    sessionOverrides: {},
    cancelledSessions: [],
  };
  if (typeof window === "undefined") return empty;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<AdminSportsState>;
    return {
      customActivities: Array.isArray(parsed.customActivities) ? parsed.customActivities : [],
      activityOverrides: parsed.activityOverrides && typeof parsed.activityOverrides === "object" ? parsed.activityOverrides : {},
      customSessions: Array.isArray(parsed.customSessions) ? parsed.customSessions : [],
      sessionOverrides: parsed.sessionOverrides && typeof parsed.sessionOverrides === "object" ? parsed.sessionOverrides : {},
      cancelledSessions: Array.isArray(parsed.cancelledSessions) ? parsed.cancelledSessions : [],
    };
  } catch {
    return empty;
  }
}

let state: AdminSportsState = readState();
const listeners = new Set<() => void>();

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* almacenamiento no disponible */
  }
}

function emit(next: AdminSportsState): void {
  state = next;
  persist();
  listeners.forEach((listener) => listener());
}

export function subscribeAdminSports(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAdminSportsState(): AdminSportsState {
  return state;
}

export function useAdminSportsState(): AdminSportsState {
  return useSyncExternalStore(subscribeAdminSports, getAdminSportsState, getAdminSportsState);
}

export function getBaseActivities(current: AdminSportsState = state): AdminSportActivity[] {
  const map = new Map<string, AdminSportActivity>();
  for (const template of SPORTS_CLASS_TEMPLATES) {
    const id = activityId(
      template.sport,
      template.category,
      template.level,
      template.durationMinutes
    );
    if (!map.has(id)) {
      map.set(id, {
        id,
        sport: template.sport,
        name: `${SPORT_INFO[template.sport].name} · ${template.category}`,
        category: template.category,
        level: template.level,
        durationMinutes: template.durationMinutes,
        capacity: template.capacity ?? 0,
        active: true,
      });
    }
  }
  return [...map.values()].map((activity) => ({
    ...activity,
    ...(current.activityOverrides[activity.id] ?? {}),
  }));
}

export function getAdminActivities(current: AdminSportsState = state): AdminSportActivity[] {
  const base = getBaseActivities(current);
  const all = [...base, ...current.customActivities];
  return all.map((activity) => ({
    ...activity,
    ...(current.activityOverrides[activity.id] ?? {}),
  }));
}

export function saveAdminActivity(activity: AdminSportActivity): void {
  const custom = state.customActivities.some((item) => item.id === activity.id);
  if (custom) {
    emit({
      ...state,
      customActivities: state.customActivities.map((item) =>
        item.id === activity.id ? activity : item
      ),
    });
    return;
  }
  const base = getBaseActivities(state).some((item) => item.id === activity.id);
  if (base) {
    emit({
      ...state,
      activityOverrides: {
        ...state.activityOverrides,
        [activity.id]: activity,
      },
    });
    return;
  }
  emit({ ...state, customActivities: [...state.customActivities, activity] });
}

export function setAdminActivityActive(id: string, active: boolean): void {
  const activity = getAdminActivities().find((item) => item.id === id);
  if (!activity) return;
  saveAdminActivity({ ...activity, active });
}

export function getActivityForSession(
  session: SportSession,
  activities: AdminSportActivity[]
): AdminSportActivity | undefined {
  return activities.find(
    (activity) =>
      activity.id === session.templateId ||
      (activity.sport === session.sport &&
        activity.category === session.category &&
        activity.level === session.level &&
        activity.durationMinutes === session.durationMinutes)
  );
}

function weekStartsBetween(from: string, to: string): Date[] {
  const first = getWeekStart(new Date(`${from}T12:00:00`));
  const last = new Date(`${to}T12:00:00`);
  const starts: Date[] = [];
  for (let cursor = first; cursor.getTime() <= last.getTime(); cursor = new Date(cursor.getTime() + 7 * 86400000)) {
    starts.push(cursor);
  }
  return starts;
}

export function getAdminSportSessionById(
  sessionId: string,
  current: AdminSportsState = state
): AdminSportSession | undefined {
  const direct = current.customSessions.find((session) => session.id === sessionId);
  if (direct) {
    return {
      ...direct,
      ...(current.sessionOverrides[sessionId] ?? {}),
      cancelled: current.cancelledSessions.includes(sessionId),
    };
  }
  const dateMatch = /(\d{4}-\d{2}-\d{2})$/.exec(sessionId);
  const date = dateMatch?.[1];
  if (!date) return undefined;
  return getAdminSportsSessions(date, date, current).find((session) => session.id === sessionId);
}

export function getAdminSportsSessions(
  from: string,
  to: string,
  current: AdminSportsState = state
): AdminSportSession[] {
  const activities = getAdminActivities(current);
  const byId = new Map<string, AdminSportSession>();
  const weeks = weekStartsBetween(from, to);

  for (const week of weeks) {
    const generated = applyFacilityAssignments(
      generateSessionsForWeek(
        SPORTS_CLASS_TEMPLATES.filter((template) => template.monitorId),
        week
      )
    );
    for (const session of generated) {
      if (session.date < from || session.date > to) continue;
      const activity = getActivityForSession(session, activities);
      if (activity && !activity.active) continue;
      const override = current.sessionOverrides[session.id];
      if (override?.date && override.date !== session.date) continue;
      byId.set(session.id, {
        ...session,
        ...override,
        cancelled: current.cancelledSessions.includes(session.id),
      });
    }
  }

  for (const session of current.customSessions) {
    if (session.date < from || session.date > to) continue;
    const activity = getActivityForSession(session, activities);
    if (activity && !activity.active) continue;
    const override = current.sessionOverrides[session.id];
    byId.set(session.id, {
      ...session,
      ...override,
      cancelled: current.cancelledSessions.includes(session.id),
    });
  }

  for (const [id, override] of Object.entries(current.sessionOverrides)) {
    if (!override.date || override.date < from || override.date > to || byId.has(id)) continue;
    const activity = getActivityForSession(override as SportSession, activities);
    if (activity && !activity.active) continue;
    byId.set(id, {
      ...(override as SportSession),
      cancelled: current.cancelledSessions.includes(id),
    });
  }

  return [...byId.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)
  );
}

export interface SportSessionInput {
  sport: SportType;
  category: string;
  level: string;
  date: string;
  start: string;
  end: string;
  durationMinutes: number;
  monitorId?: string;
  court: string;
  capacity: number | null;
  seriesId?: string;
}

export function getPublishedSportSessions(
  from: string,
  to: string,
  current: AdminSportsState = state
): SportSession[] {
  return getAdminSportsSessions(from, to, current)
    .filter((session) => !session.cancelled)
    .map(({ cancelled: _cancelled, ...session }) => session);
}

export function getSportSessionEditTargets(
  session: AdminSportSession,
  scope: SportSessionEditScope,
  current: AdminSportsState = state
): AdminSportSession[] {
  if (scope === "single" || !session.seriesId) return [session];
  return current.customSessions
    .filter(
      (item) =>
        item.seriesId === session.seriesId &&
        (scope === "series" || item.date >= session.date)
    )
    .map((item) => ({
      ...item,
      ...(current.sessionOverrides[item.id] ?? {}),
      cancelled: current.cancelledSessions.includes(item.id),
    }));
}

export function saveAdminSportSessionSeries(
  input: SportSessionInput,
  sessionId: string,
  scope: SportSessionEditScope,
  current: AdminSportsState = state
): number {
  const existing = getAdminSportSessionById(sessionId, current);
  if (!existing || scope === "single" || !existing.seriesId) {
    saveAdminSportSession(input, sessionId, current);
    return 1;
  }
  const targets = getSportSessionEditTargets(existing, scope, current);
  const targetIds = new Set(targets.map((target) => target.id));
  emit({
    ...current,
    customSessions: current.customSessions.map((item) => {
      if (!targetIds.has(item.id)) return item;
      const full = {
        ...item,
        ...(current.sessionOverrides[item.id] ?? {}),
      } as SportSession;
      return {
        ...full,
        ...input,
        id: item.id,
        templateId: item.templateId,
        date: full.date,
        seriesId: existing.seriesId,
      };
    }),
  });
  return targets.length;
}

export type SportSessionEditScope = "single" | "following" | "series";

export function saveAdminSportSession(
  input: SportSessionInput,
  sessionId?: string,
  current: AdminSportsState = state
): AdminSportSession {
  const existing = sessionId ? getAdminSportSessionById(sessionId, current) : undefined;
  const session: SportSession = {
    id: sessionId ?? `admin-sport-${Date.now()}`,
    templateId:
      existing?.templateId ??
      activityId(input.sport, input.category, input.level, input.durationMinutes),
    ...input,
    seriesId: input.seriesId ?? existing?.seriesId,
  };

  if (sessionId && existing && !current.customSessions.some((item) => item.id === sessionId)) {
    emit({
      ...current,
      sessionOverrides: { ...current.sessionOverrides, [sessionId]: session },
    });
  } else if (sessionId && current.customSessions.some((item) => item.id === sessionId)) {
    emit({
      ...current,
      customSessions: current.customSessions.map((item) =>
        item.id === sessionId ? session : item
      ),
    });
  } else {
    emit({
      ...current,
      customSessions: [...current.customSessions, session],
    });
  }

  return { ...session, cancelled: false };
}

export function saveAdminSportSessions(
  inputs: SportSessionInput[],
  current: AdminSportsState = state
): AdminSportSession[] {
  if (inputs.length === 0) return [];
  const stamp = Date.now();
  const sessions: SportSession[] = inputs.map((input, index) => ({
    id: `admin-sport-${stamp}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    templateId: activityId(input.sport, input.category, input.level, input.durationMinutes),
    ...input,
  }));
  emit({ ...current, customSessions: [...current.customSessions, ...sessions] });
  return sessions.map((session) => ({ ...session, cancelled: false }));
}

export function cancelAdminSportSession(sessionId: string, current: AdminSportsState = state): void {
  if (current.cancelledSessions.includes(sessionId)) return;
  emit({
    ...current,
    cancelledSessions: [...current.cancelledSessions, sessionId],
  });
}

