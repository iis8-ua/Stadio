import { useSyncExternalStore } from "react";
import type {
  FacilityReservation,
  FacilityResource,
  FacilityType,
  SportSession,
  SportType,
} from "../../types";
import { combineLocalDateTime } from "../../utils/date";
import { timeRangesOverlap } from "../facilities/availability";
import {
  getFacilityDefinition,
  getFacilityResource,
} from "../facilities/facilityConfig";
import { getFacilitySpaces } from "../facilities/spacesStore";

export interface SportsFacilityAssignment {
  sessionId: string;
  facilityType: FacilityType;
  resourceId: string;
  resourceName: string;
  updatedAt: string;
}

export interface FacilityOption {
  resource: FacilityResource;
  facilityType: FacilityType;
  current: boolean;
  available: boolean;
  detail: string;
}

export type FacilityAvailabilityReason =
  | "available"
  | "current"
  | "occupied_class"
  | "occupied_reservation";

export interface FacilityAvailability {
  available: boolean;
  reason: FacilityAvailabilityReason;
  detail: string;
}

export type FacilityAssignmentValidation =
  | { ok: true; resource: FacilityResource }
  | {
      ok: false;
      code?: "invalid" | "forbidden" | "finished" | "incompatible" | "occupied";
      message: string;
    };

const STORAGE_KEY = "stadio.sportsFacilityAssignments.v1";

function normalize(value: unknown): SportsFacilityAssignment | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Partial<SportsFacilityAssignment>;
  const valid =
    typeof record.sessionId === "string" &&
    (record.facilityType === "padel" || record.facilityType === "tennis") &&
    typeof record.resourceId === "string" &&
    typeof record.resourceName === "string" &&
    typeof record.updatedAt === "string";
  return valid ? (record as SportsFacilityAssignment) : null;
}

function readAssignments(): SportsFacilityAssignment[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .map(normalize)
      .filter((record): record is SportsFacilityAssignment => {
        if (!record) return false;
        if (seen.has(record.sessionId)) return false;
        seen.add(record.sessionId);
        return true;
      });
  } catch {
    return [];
  }
}

let assignments: SportsFacilityAssignment[] = readAssignments();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(next: SportsFacilityAssignment[]): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function subscribeSportsFacilityAssignments(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSportsFacilityAssignments(): SportsFacilityAssignment[] {
  return assignments;
}

export function useSportsFacilityAssignments(): SportsFacilityAssignment[] {
  return useSyncExternalStore(
    subscribeSportsFacilityAssignments,
    getSportsFacilityAssignments,
    getSportsFacilityAssignments
  );
}

export function facilityTypeForSport(sport: SportType): FacilityType {
  return sport;
}

export function facilityKindLabel(resource: FacilityResource): string {
  if (resource.kind === "exterior") return "Exterior";
  if (resource.kind === "cubierta") return "Cubierta";
  if (resource.kind === "lenta") return "Calle lenta";
  return "Normal";
}

export function getBaseFacilityResource(session: SportSession): FacilityResource | null {
  const type = facilityTypeForSport(session.sport);
  const definition = getFacilityDefinition(type);
  const court = session.court?.trim();
  if (!court || court === "Por asignar") return null;

  const exact = definition.resources.find(
    (resource) => resource.name.toLowerCase() === court.toLowerCase()
  );
  if (exact) return exact;

  if (type === "padel") {
    const match = /(?:pista|pádel|padel)\s*(\d+)/i.exec(court);
    if (match) return getFacilityResource(type, `padel-${match[1]}`) ?? null;
  }

  return null;
}

export function getCurrentFacility(
  session: SportSession,
  currentAssignments: SportsFacilityAssignment[] = assignments
): FacilityResource | null {
  const assignment = currentAssignments.find(
    (record) => record.sessionId === session.id
  );
  if (assignment) {
    const resource = getFacilityResource(
      assignment.facilityType,
      assignment.resourceId
    );
    if (resource) return resource;
    return {
      id: assignment.resourceId,
      name: assignment.resourceName,
    };
  }
  return getBaseFacilityResource(session);
}

export function applyFacilityAssignments(
  sessions: SportSession[],
  currentAssignments: SportsFacilityAssignment[] = assignments
): SportSession[] {
  const bySession = new Map(
    currentAssignments.map((assignment) => [assignment.sessionId, assignment])
  );
  return sessions.map((session) => {
    const assignment = bySession.get(session.id);
    if (assignment) return { ...session, court: assignment.resourceName };
    const baseFacility = getBaseFacilityResource(session);
    return baseFacility ? { ...session, court: baseFacility.name } : session;
  });
}

export function getFacilityAvailability(
  session: SportSession,
  resourceId: string,
  allSessions: SportSession[],
  facilityReservations: FacilityReservation[],
  currentAssignments: SportsFacilityAssignment[] = assignments
): FacilityAvailability {
  const type = facilityTypeForSport(session.sport);
  const resource = getFacilityResource(type, resourceId);
  const current = getCurrentFacility(session, currentAssignments);

  if (!resource) {
    return {
      available: false,
      reason: "occupied_class",
      detail: "La instalación no existe.",
    };
  }

  const space = getFacilitySpaces().find((item) => item.id === resource.id);
  if (space && space.status !== "Disponible") {
    return {
      available: false,
      reason: "occupied_class",
      detail: `La instalación no está disponible: ${space.status}.`,
    };
  }

  if (current?.id === resource.id) {
    return {
      available: true,
      reason: "current",
      detail: "Instalación actual.",
    };
  }

  const sessions = applyFacilityAssignments(allSessions, currentAssignments);
  for (const other of sessions) {
    if (other.id === session.id || other.date !== session.date) continue;
    if (!timeRangesOverlap(session.start, session.end, other.start, other.end)) {
      continue;
    }
    const otherFacility = getCurrentFacility(other, currentAssignments);
    if (otherFacility?.id === resource.id) {
      return {
        available: false,
        reason: "occupied_class",
        detail: "Ocupada por otra clase en el mismo horario.",
      };
    }
  }

  const reservationConflict = facilityReservations.find(
    (reservation) =>
      reservation.facilityType === type &&
      reservation.resourceId === resource.id &&
      reservation.date === session.date &&
      timeRangesOverlap(session.start, session.end, reservation.start, reservation.end)
  );
  if (reservationConflict) {
    return {
      available: false,
      reason: "occupied_reservation",
      detail: "Ocupada por una reserva de instalación en el mismo horario.",
    };
  }

  return {
    available: true,
    reason: "available",
    detail: "Disponible para el horario de la clase.",
  };
}

export function getFacilityOptions(
  session: SportSession,
  allSessions: SportSession[],
  facilityReservations: FacilityReservation[],
  currentAssignments: SportsFacilityAssignment[] = assignments
): FacilityOption[] {
  const type = facilityTypeForSport(session.sport);
  const current = getCurrentFacility(session, currentAssignments);

  return getFacilityDefinition(type).resources.map((resource) => {
    const availability = getFacilityAvailability(
      session,
      resource.id,
      allSessions,
      facilityReservations,
      currentAssignments
    );
    return {
      resource,
      facilityType: type,
      current: current?.id === resource.id,
      available: availability.available,
      detail: availability.detail,
    };
  });
}

export function validateFacilityAssignment(input: {
  session: SportSession;
  resourceId: string;
  allSessions: SportSession[];
  facilityReservations: FacilityReservation[];
  monitorId: string;
  assignments?: SportsFacilityAssignment[];
  now?: Date;
}): FacilityAssignmentValidation {
  const now = input.now ?? new Date();
  if (!input.session.monitorId || input.session.monitorId !== input.monitorId) {
    return {
      ok: false,
      code: "forbidden",
      message: "No puedes cambiar la instalación de una clase que no tienes asignada.",
    };
  }

  const end = combineLocalDateTime(input.session.date, input.session.end);
  if (end.getTime() <= now.getTime()) {
    return {
      ok: false,
      code: "finished",
      message: "La clase ya ha finalizado; no se puede cambiar su instalación.",
    };
  }

  const type = facilityTypeForSport(input.session.sport);
  const resource = getFacilityResource(type, input.resourceId);
  if (!resource) {
    return {
      ok: false,
      code: "invalid",
      message: "La instalación seleccionada no existe o no es compatible con la actividad.",
    };
  }
  if (resource.id && !getFacilityResource(type, resource.id)) {
    return {
      ok: false,
      code: "incompatible",
      message: "La instalación no es compatible con la actividad de la clase.",
    };
  }

  const availability = getFacilityAvailability(
    input.session,
    input.resourceId,
    input.allSessions,
    input.facilityReservations,
    input.assignments
  );
  if (!availability.available) {
    return {
      ok: false,
      code: "occupied",
      message: availability.detail,
    };
  }

  return { ok: true, resource };
}

export type FacilityAssignmentResult =
  | { ok: true; assignment: SportsFacilityAssignment }
  | { ok: false; message: string };

export function setSportsFacilityAssignment(input: {
  session: SportSession;
  resourceId: string;
  allSessions: SportSession[];
  facilityReservations: FacilityReservation[];
  monitorId: string;
  now?: Date;
}): FacilityAssignmentResult {
  const validation = validateFacilityAssignment(input);
  if (!validation.ok) return { ok: false, message: validation.message };

  const assignment: SportsFacilityAssignment = {
    sessionId: input.session.id,
    facilityType: facilityTypeForSport(input.session.sport),
    resourceId: validation.resource.id,
    resourceName: validation.resource.name,
    updatedAt: (input.now ?? new Date()).toISOString(),
  };
  const next = [
    ...assignments.filter((record) => record.sessionId !== input.session.id),
    assignment,
  ];
  if (!persist(next)) {
    return {
      ok: false,
      message: "No se pudo guardar la instalación. La asignación anterior se mantiene.",
    };
  }
  assignments = next;
  emit();
  return { ok: true, assignment };
}
