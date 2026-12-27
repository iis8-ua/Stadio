import type {
  SportClassTemplate,
  SportSession,
  SportType,
  SportsReservation,
} from "../../types";
import { addLocalDays, formatDateShort, toLocalDateKey } from "../../utils/date";
import { SPORT_INFO } from "./sportsConfig";
import {
  getSessionOccupancy,
  getSessionReservations,
} from "./sportsMonitorData";
import { generateSessionsForWeek, getWeekStart } from "./sportsSchedule";

export type SportsAnalysisPeriod = "current" | "previous" | "4w" | "3m";

export const SPORTS_PERIOD_OPTIONS: {
  value: SportsAnalysisPeriod;
  label: string;
}[] = [
  { value: "current", label: "Esta semana" },
  { value: "previous", label: "Semana anterior" },
  { value: "4w", label: "Últimas 4 semanas" },
  { value: "3m", label: "Últimos 3 meses" },
];

const LOW_OCCUPANCY_PCT = 50;

export interface SportsPeriodRange {
  period: SportsAnalysisPeriod;
  weeks: Date[];
  comparisonWeeks: Date[];
  label: string;
  comparisonLabel: string;
}

function weekRangeLabel(start: Date, end: Date): string {
  return `${formatDateShort(toLocalDateKey(start))} – ${formatDateShort(
    toLocalDateKey(end)
  )}`;
}

export function getSportsPeriodRange(
  period: SportsAnalysisPeriod,
  now: Date = new Date()
): SportsPeriodRange {
  const currentWeek = getWeekStart(now);
  let weeks: Date[];

  if (period === "previous") {
    weeks = [addLocalDays(currentWeek, -7)];
  } else if (period === "4w") {
    weeks = Array.from({ length: 4 }, (_, index) =>
      addLocalDays(currentWeek, -(3 - index) * 7)
    );
  } else if (period === "3m") {
    weeks = Array.from({ length: 13 }, (_, index) =>
      addLocalDays(currentWeek, -(12 - index) * 7)
    );
  } else {
    weeks = [currentWeek];
  }

  const comparisonWeeks = weeks.map((start) =>
    addLocalDays(start, -weeks.length * 7)
  );

  return {
    period,
    weeks,
    comparisonWeeks,
    label: weekRangeLabel(weeks[0], addLocalDays(weeks[weeks.length - 1], 5)),
    comparisonLabel: weekRangeLabel(
      comparisonWeeks[0],
      addLocalDays(comparisonWeeks[comparisonWeeks.length - 1], 5)
    ),
  };
}

export function getSessionsForWeeks(
  templates: SportClassTemplate[],
  weekStarts: Date[]
): SportSession[] {
  return weekStarts.flatMap((weekStart) =>
    generateSessionsForWeek(templates, weekStart)
  );
}

/** Reservas únicas de grupo para el conjunto de sesiones indicado. */
export function getUniqueReservationsForSessions(
  sessions: SportSession[],
  reservations: SportsReservation[]
): SportsReservation[] {
  const sessionIds = new Set(sessions.map((session) => session.id));
  const seen = new Set<string>();
  const output: SportsReservation[] = [];

  for (const reservation of reservations) {
    if (
      reservation.serviceType !== "group_class" ||
      !reservation.sessionId ||
      !sessionIds.has(reservation.sessionId)
    ) {
      continue;
    }
    const key = `${reservation.sessionId}|${reservation.ownerId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(reservation);
  }

  return output;
}

export type AttentionType =
  | "configuration"
  | "overlap"
  | "full"
  | "low_occupancy";

export interface AttentionItem {
  id: string;
  type: AttentionType;
  typeLabel: string;
  session: SportSession;
  relatedSession?: SportSession;
  detail: string;
  recommendation: string;
}

export interface DemandBySport {
  sport: SportType;
  name: string;
  reservations: number;
  sharePct: number;
}

export interface PeriodComparison {
  reservations: number;
  hasData: boolean;
  deltaPct: number | null;
}

export interface SportsPeriodMetrics {
  classCount: number;
  reservationCount: number;
  occupancyPct: number | null;
  capacityKnownClassCount: number;
  capacityPendingClassCount: number;
  unlimitedClassCount: number;
  knownCapacitySeats: number;
  bookedKnownCapacity: number;
  fullClassCount: number;
  availableClassCount: number;
  lowOccupancyClassCount: number;
  attentionItems: AttentionItem[];
  attentionClassCount: number;
  demandBySport: DemandBySport[];
  leadingSport: DemandBySport | null;
  comparison: PeriodComparison;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function addAttentionItem(items: AttentionItem[], item: AttentionItem): void {
  items.push(item);
}

function getAttentionItems(
  sessions: SportSession[],
  reservations: SportsReservation[],
  now: Date
): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const session of sessions) {
    const occupancy = getSessionOccupancy(session, reservations, now);
    const reasons = occupancy.attentionReasons;
    if (reasons.length === 0) continue;

    const hasCourt = reasons.includes("Pista por asignar");
    const hasCapacity = reasons.includes("Aforo por configurar");

    const recommendation =
      hasCourt && hasCapacity
        ? "Revisa con coordinación la pista y el aforo de la clase antes de la sesión."
        : hasCourt
          ? "Revisa con coordinación la asignación de la instalación antes de la sesión."
          : hasCapacity
            ? "Consulta con coordinación la configuración del aforo para poder analizar la ocupación."
            : "Revisa con coordinación la asignación del monitor.";

    addAttentionItem(items, {
      id: `configuration-${session.id}`,
      type: "configuration",
      typeLabel: "Configuración de la clase",
      session,
      detail: reasons.join(" · "),
      recommendation,
    });
  }

  for (let index = 0; index < sessions.length; index += 1) {
    const a = sessions[index];
    for (let other = index + 1; other < sessions.length; other += 1) {
      const b = sessions[other];
      if (a.date !== b.date) continue;
      const overlaps =
        timeToMinutes(a.start) < timeToMinutes(b.end) &&
        timeToMinutes(b.start) < timeToMinutes(a.end);
      if (!overlaps) continue;

      addAttentionItem(items, {
        id: `overlap-${a.id}-${b.id}`,
        type: "overlap",
        typeLabel: "Posible solapamiento",
        session: a,
        relatedSession: b,
        detail: `${SPORT_INFO[a.sport].name} ${a.start}–${a.end} coincide con ${SPORT_INFO[b.sport].name} ${b.start}–${b.end}.`,
        recommendation:
          "Comprueba con coordinación la asignación de monitor o pista para evitar dar dos clases a la vez.",
      });
    }
  }

  for (const session of sessions) {
    if (typeof session.capacity !== "number" || session.capacity <= 0) continue;
    const occupancy = getSessionOccupancy(session, reservations, now);
    const pct = Math.round((occupancy.booked / session.capacity) * 100);

    if (occupancy.isFull) {
      addAttentionItem(items, {
        id: `full-${session.id}`,
        type: "full",
        typeLabel: "Clase completa",
        session,
        detail: `${occupancy.booked}/${session.capacity} plazas ocupadas (${pct}%).`,
        recommendation:
          "Ten en cuenta esta demanda al planificar las próximas sesiones y coméntalo con coordinación.",
      });
    } else if (pct < LOW_OCCUPANCY_PCT) {
      addAttentionItem(items, {
        id: `low-${session.id}`,
        type: "low_occupancy",
        typeLabel: "Ocupación baja",
        session,
        detail: `${occupancy.booked}/${session.capacity} plazas ocupadas (${pct}%).`,
        recommendation:
          "Revisa con coordinación si el horario o el nivel encajan con la demanda actual.",
      });
    }
  }

  const rank: Record<AttentionType, number> = {
    configuration: 0,
    overlap: 1,
    full: 2,
    low_occupancy: 3,
  };
  return items.sort(
    (a, b) =>
      rank[a.type] - rank[b.type] ||
      a.session.date.localeCompare(b.session.date) ||
      a.session.start.localeCompare(b.session.start)
  );
}

function demandBySport(reservations: SportsReservation[]): DemandBySport[] {
  const total = reservations.length;
  return (["padel", "tennis"] as SportType[]).map((sport) => {
    const count = reservations.filter((reservation) => reservation.sport === sport).length;
    return {
      sport,
      name: SPORT_INFO[sport].name,
      reservations: count,
      sharePct: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });
}

export function getPeriodMetrics(
  sessions: SportSession[],
  reservations: SportsReservation[],
  comparisonReservations: SportsReservation[],
  now: Date = new Date()
): SportsPeriodMetrics {
  const periodReservations = getUniqueReservationsForSessions(sessions, reservations);
  const attentionItems = getAttentionItems(sessions, periodReservations, now);
  const attentionClassIds = new Set<string>();
  for (const item of attentionItems) {
    attentionClassIds.add(item.session.id);
    if (item.relatedSession) attentionClassIds.add(item.relatedSession.id);
  }

  const knownCapacitySessions = sessions.filter(
    (session) => typeof session.capacity === "number"
  );
  const capacityTotal = knownCapacitySessions.reduce(
    (total, session) => total + (session.capacity as number),
    0
  );
  const bookedKnown = knownCapacitySessions.reduce(
    (total, session) =>
      total + getSessionReservations(session.id, periodReservations).length,
    0
  );
  const occupancyPct =
    capacityTotal > 0 ? Math.round((bookedKnown / capacityTotal) * 100) : null;

  let fullClassCount = 0;
  let availableClassCount = 0;
  let lowOccupancyClassCount = 0;
  for (const session of knownCapacitySessions) {
    const occupancy = getSessionOccupancy(session, periodReservations, now);
    if (occupancy.isFull) fullClassCount += 1;
    if (occupancy.remaining !== null && occupancy.remaining > 0) {
      availableClassCount += 1;
    }
    if (session.capacity && session.capacity > 0) {
      const pct = Math.round((occupancy.booked / session.capacity) * 100);
      if (!occupancy.isFull && pct < LOW_OCCUPANCY_PCT) lowOccupancyClassCount += 1;
    }
  }

  const demand = demandBySport(periodReservations);
  const sortedDemand = [...demand].sort((a, b) => b.reservations - a.reservations);
  const leadingSport =
    periodReservations.length > 0 &&
    sortedDemand[0] &&
    sortedDemand[0].reservations !== sortedDemand[1]?.reservations
      ? sortedDemand[0]
      : null;

  const comparisonCount = comparisonReservations.length;
  const comparison: PeriodComparison = {
    reservations: comparisonCount,
    hasData: comparisonCount > 0,
    deltaPct:
      comparisonCount > 0
        ? Math.round(
            ((periodReservations.length - comparisonCount) / comparisonCount) * 1000
          ) / 10
        : null,
  };

  return {
    classCount: sessions.length,
    reservationCount: periodReservations.length,
    occupancyPct,
    capacityKnownClassCount: knownCapacitySessions.length,
    capacityPendingClassCount: sessions.filter(
      (session) => session.capacity === undefined
    ).length,
    unlimitedClassCount: sessions.filter((session) => session.capacity === null).length,
    knownCapacitySeats: capacityTotal,
    bookedKnownCapacity: bookedKnown,
    fullClassCount,
    availableClassCount,
    lowOccupancyClassCount,
    attentionItems,
    attentionClassCount: attentionClassIds.size,
    demandBySport: demand,
    leadingSport,
    comparison,
  };
}

export interface WeeklyDemandPoint {
  weekStart: string;
  label: string;
  reservations: number;
  classCount: number;
}

export function getWeeklyDemand(
  templates: SportClassTemplate[],
  weekStarts: Date[],
  reservations: SportsReservation[]
): WeeklyDemandPoint[] {
  return weekStarts.map((start) => {
    const sessions = generateSessionsForWeek(templates, start);
    const weeklyReservations = getUniqueReservationsForSessions(sessions, reservations);
    const date = new Date(start);
    return {
      weekStart: toLocalDateKey(start),
      label: date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" }),
      reservations: weeklyReservations.length,
      classCount: sessions.length,
    };
  });
}

export interface DemandBreakdown {
  total: number;
  byDay: { label: string; count: number }[];
  byTime: { label: string; count: number }[];
  byLevel: { label: string; count: number }[];
  peakDayTime: { label: string; count: number } | null;
}

const DAY_LABELS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

const TIME_BANDS = [
  { label: "08–12", from: 8, to: 12 },
  { label: "12–17", from: 12, to: 17 },
  { label: "17–21", from: 17, to: 21 },
  { label: "21–24", from: 21, to: 24 },
];

export function getDemandBreakdown(
  sessions: SportSession[],
  periodReservations: SportsReservation[]
): DemandBreakdown {
  const sessionById = new Map(sessions.map((session) => [session.id, session]));
  const dayCounts = new Map<string, number>(DAY_LABELS.map((label) => [label, 0]));
  const timeCounts = new Map<string, number>(TIME_BANDS.map((band) => [band.label, 0]));
  const levelCounts = new Map<string, number>();
  const slotCounts = new Map<string, number>();

  for (const reservation of periodReservations) {
    const session = reservation.sessionId
      ? sessionById.get(reservation.sessionId)
      : undefined;
    if (!session) continue;

    const day = DAY_LABELS[(new Date(`${session.date}T12:00:00`).getDay() + 6) % 7];
    const hour = Number(session.start.slice(0, 2));
    const band =
      TIME_BANDS.find((item) => hour >= item.from && hour < item.to)?.label ??
      TIME_BANDS[TIME_BANDS.length - 1].label;
    const level = `${SPORT_INFO[session.sport].name} · ${session.level}`;

    dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
    timeCounts.set(band, (timeCounts.get(band) ?? 0) + 1);
    levelCounts.set(level, (levelCounts.get(level) ?? 0) + 1);
    const slotKey = `${day}|${band}`;
    slotCounts.set(slotKey, (slotCounts.get(slotKey) ?? 0) + 1);
  }

  const peak = [...slotCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  const [peakDay, peakBand] = peak ? peak[0].split("|") : ["", ""];

  return {
    total: periodReservations.length,
    byDay: DAY_LABELS.map((label) => ({ label, count: dayCounts.get(label) ?? 0 })),
    byTime: TIME_BANDS.map((band) => ({
      label: band.label,
      count: timeCounts.get(band.label) ?? 0,
    })),
    byLevel: [...levelCounts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    peakDayTime:
      peak && peak[1] > 0
        ? { label: `${peakDay} · ${peakBand}`, count: peak[1] }
        : null,
  };
}

export interface SportsRecommendation {
  id: string;
  title: string;
  why: string;
  action: string;
  tone: "warning" | "info" | "positive";
}

export function buildSportsRecommendations(
  metrics: SportsPeriodMetrics,
  breakdown: DemandBreakdown
): SportsRecommendation[] {
  const recommendations: SportsRecommendation[] = [];
  const configuration = metrics.attentionItems.filter(
    (item) => item.type === "configuration"
  );
  const overlaps = metrics.attentionItems.filter((item) => item.type === "overlap");

  if (configuration.length > 0) {
    const classes = new Set(configuration.map((item) => item.session.id)).size;
    const hasCourt = configuration.some((item) => item.detail.includes("Pista"));
    const hasCapacity = configuration.some((item) => item.detail.includes("Aforo"));
    const reason = [hasCourt ? "pista" : null, hasCapacity ? "aforo" : null]
      .filter(Boolean)
      .join(" y ");
    recommendations.push({
      id: "configuration",
      title: "Revisa la configuración de tus clases",
      why: `${classes} ${classes === 1 ? "clase tiene" : "clases tienen"} ${reason} pendiente en el periodo.`,
      action:
        "Consúltalo con coordinación para que la instalación y el aforo estén definidos antes de las sesiones.",
      tone: "warning",
    });
  }

  if (overlaps.length > 0) {
    recommendations.push({
      id: "overlap",
      title: "Revisa los solapamientos de horario",
      why: `Se detectan ${overlaps.length} ${overlaps.length === 1 ? "coincidencia" : "coincidencias"} entre clases de tu agenda.`,
      action:
        "Comprueba con coordinación la asignación de monitor o pista para no coincidir en dos sesiones.",
      tone: "warning",
    });
  }

  if (metrics.fullClassCount > 0) {
    recommendations.push({
      id: "full",
      title: "Hay clases con demanda alta",
      why: `${metrics.fullClassCount} ${metrics.fullClassCount === 1 ? "clase alcanzó" : "clases alcanzaron"} el 100% de su capacidad configurada.`,
      action:
        "Tenlo en cuenta al planificar próximas sesiones y revisa la disponibilidad con coordinación.",
      tone: "info",
    });
  }

  if (metrics.lowOccupancyClassCount > 0) {
    recommendations.push({
      id: "low-occupancy",
      title: "Revisa las clases con ocupación baja",
      why: `${metrics.lowOccupancyClassCount} ${metrics.lowOccupancyClassCount === 1 ? "clase está" : "clases están"} por debajo del ${LOW_OCCUPANCY_PCT}% de su capacidad.`,
      action:
        "Consúltalo con coordinación si el horario o el nivel pueden estar limitando la demanda.",
      tone: "info",
    });
  }

  if (metrics.leadingSport && metrics.reservationCount > 0) {
    const share = metrics.leadingSport.sharePct;
    recommendations.push({
      id: "leading-sport",
      title: `${metrics.leadingSport.name} concentra la demanda`,
      why: `${share}% de las reservas del periodo son de ${metrics.leadingSport.name} (${metrics.leadingSport.reservations} de ${metrics.reservationCount}).`,
      action:
        "Prepara especialmente esas sesiones y revisa con coordinación la disponibilidad de pistas.",
      tone: "info",
    });
  }

  if (breakdown.peakDayTime && metrics.reservationCount > 0) {
    recommendations.push({
      id: "peak-slot",
      title: "Franja con mayor demanda",
      why: `${breakdown.peakDayTime.label} concentra ${breakdown.peakDayTime.count} de las ${metrics.reservationCount} reservas del periodo.`,
      action:
        "Prepara esas sesiones con antelación y revisa la carga de pistas con coordinación.",
      tone: "info",
    });
  }

  if (
    metrics.comparison.hasData &&
    metrics.comparison.deltaPct !== null &&
    Math.abs(metrics.comparison.deltaPct) >= 10
  ) {
    const up = metrics.comparison.deltaPct > 0;
    recommendations.push({
      id: "comparison",
      title: up ? "Las reservas están al alza" : "Las reservas han bajado",
      why: `${up ? "+" : ""}${metrics.comparison.deltaPct}% respecto al periodo anterior (${metrics.reservationCount} frente a ${metrics.comparison.reservations} reservas).`,
      action: up
        ? "Mantén la planificación y el seguimiento de la demanda en las próximas semanas."
        : "Revisa con coordinación si el horario o la organización están influyendo en la demanda.",
      tone: up ? "positive" : "info",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      id: "all-clear",
      title: "Sin incidencias relevantes",
      why: "No se detectan pistas sin asignar, aforos pendientes ni solapamientos en el periodo.",
      action: "Mantén el seguimiento de reservas y la revisión semanal de tu agenda.",
      tone: "positive",
    });
  }

  return recommendations.slice(0, 3);
}

export interface SportsAnalysis {
  period: SportsPeriodRange;
  metrics: SportsPeriodMetrics;
  weeklyDemand: WeeklyDemandPoint[];
  breakdown: DemandBreakdown;
  recommendations: SportsRecommendation[];
}

export function getSportsAnalysis(
  templates: SportClassTemplate[],
  reservations: SportsReservation[],
  period: SportsAnalysisPeriod,
  now: Date = new Date()
): SportsAnalysis {
  const range = getSportsPeriodRange(period, now);
  const sessions = getSessionsForWeeks(templates, range.weeks);
  const comparisonSessions = getSessionsForWeeks(templates, range.comparisonWeeks);
  const periodReservations = getUniqueReservationsForSessions(sessions, reservations);
  const comparisonReservations = getUniqueReservationsForSessions(
    comparisonSessions,
    reservations
  );
  const metrics = getPeriodMetrics(
    sessions,
    periodReservations,
    comparisonReservations,
    now
  );
  const weeklyDemand = getWeeklyDemand(templates, range.weeks, reservations);
  const breakdown = getDemandBreakdown(sessions, periodReservations);
  const recommendations = buildSportsRecommendations(metrics, breakdown);

  return { period: range, metrics, weeklyDemand, breakdown, recommendations };
}
