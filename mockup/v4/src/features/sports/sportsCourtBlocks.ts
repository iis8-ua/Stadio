import type { FacilityType } from "../../types";
import { getAdminSportsState } from "./adminSportsStore";
import { getPublishedSportSessions } from "./adminSportsStore";
import {
  applyFacilityAssignments,
  getCurrentFacility,
  getSportsFacilityAssignments,
  type SportsFacilityAssignment,
} from "./sportsFacilityAssignments";

export interface SportCourtBlock {
  sessionId: string;
  facilityType: FacilityType;
  resourceId: string;
  date: string;
  start: string;
  end: string;
}

/**
 * Franjas de pista ocupadas por clases deportivas publicadas (no canceladas).
 * Se usan para bloquear reservas normales de instalación mientras la clase siga activa.
 */
export function getSportCourtBlocks(
  from: string,
  to: string,
  assignments: SportsFacilityAssignment[] = getSportsFacilityAssignments()
): SportCourtBlock[] {
  const sportsState = getAdminSportsState();
  const sessions = applyFacilityAssignments(
    getPublishedSportSessions(from, to, sportsState),
    assignments
  );
  const blocks: SportCourtBlock[] = [];
  for (const session of sessions) {
    if (session.sport !== "padel" && session.sport !== "tennis") continue;
    const resource = getCurrentFacility(session, assignments);
    if (!resource) continue;
    blocks.push({
      sessionId: session.id,
      facilityType: session.sport,
      resourceId: resource.id,
      date: session.date,
      start: session.start,
      end: session.end,
    });
  }
  return blocks;
}
