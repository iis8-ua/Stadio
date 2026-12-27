import type { Client } from "../../types";
import { getScheduleForClient } from "../routines/routineAssignments";
import { daysSinceLastWorkout, getMyClients } from "./trainerAnalysis";

/**
 * Reglas iniciales de seguimiento. No son umbrales de negocio cerrados:
 * quedan pendientes de configurar/validar con el centro.
 */
const RECENT_ACTIVITY_DAYS = 2;
const REVIEW_ACTIVITY_DAYS = 7;
const GOOD_ADHERENCE_PCT = 80;
const REVIEW_ADHERENCE_PCT = 50;

export type CoachClientStatus = "good" | "watch" | "review";

export interface CoachClientInsight {
  client: Client;
  plannedSessions: number;
  /** Sesiones de la semana cuya fecha ya ha vencido. */
  dueSessions: number;
  weeklyTarget: number;
  pendingSessions: number;
  completedSessions: number | null;
  adherencePct: number | null;
  daysSinceLastWorkout: number | null;
  lastActivityLabel: string;
  status: CoachClientStatus;
  statusLabel: string;
  reviewReason: string | null;
}

export interface CoachIndicators {
  activeClients: number;
  weeklyAdherence: number | null;
  pendingSessions: number;
  clientsNeedingReview: number;
}

export interface CoachAction {
  id: string;
  title: string;
  clientId?: string;
  clientName?: string;
  reason: string;
  action: string;
  priority: "high" | "medium" | "low";
  to: string;
  linkLabel: string;
}

export interface CoachPriority {
  title: string;
  finding: string;
  data: string[];
  why: string;
  action: string;
  to: string;
  linkLabel: string;
  tone: "positive" | "warning" | "neutral";
}

export interface CoachAnalysis {
  priority: CoachPriority;
  indicators: CoachIndicators;
  clients: CoachClientInsight[];
  actions: CoachAction[];
  hasClients: boolean;
}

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

function lastActivityLabel(days: number | null): string {
  if (days === null) return "Sin datos";
  if (days === 0) return "Hoy";
  if (days === 1) return "Ayer";
  return `Hace ${days} días`;
}

/**
 * Criterios deterministas de seguimiento:
 * - `review`: no tiene sesiones planificadas esta semana (con objetivo > 0)
 *   o lleva más de 7 días sin actividad registrada.
 * - `watch`: tiene sesiones pendientes de planificar o su última actividad
 *   fue hace más de 2 días.
 * - `good`: cumple la planificación semanal y tiene actividad reciente.
 *
 * No se calcula adherencia porcentual porque el modelo actual no guarda
 * sesiones completadas por cliente. Cuando exista ese dato, se podrá usar
 * `completedSessions / plannedSessions`.
 */
export function getCoachAnalysis(trainerId: string, now: Date = new Date()): CoachAnalysis {
  const myClients = getMyClients(trainerId);
  const weekSet = new Set(
    Array.from({ length: 7 }, (_, index) => toIso(addDays(mondayOf(now), index)))
  );
  const todayIso = toIso(now);

  const clientsInsight: CoachClientInsight[] = myClients.map((client) => {
    const weeklyTarget = parseInt(client.frequency, 10) || 0;
    const weekEntries = getScheduleForClient(client.id).filter((entry) =>
      weekSet.has(entry.date)
    );
    const plannedSessions = weekEntries.length;
    const dueEntries = weekEntries.filter((entry) => entry.date <= todayIso);
    const dueSessions = dueEntries.length;
    const completedSessions = dueEntries.filter((entry) => entry.completed === true).length;
    const adherencePct =
      dueSessions > 0 ? Math.round((completedSessions / dueSessions) * 100) : null;
    const pendingSessions = Math.max(0, weeklyTarget - plannedSessions);
    const daysSince = daysSinceLastWorkout(client.lastWorkout);

    let status: CoachClientStatus;
    let reviewReason: string | null = null;

    if (weeklyTarget === 0) {
      status = "watch";
      reviewReason = "Sin objetivo semanal definido en su ficha.";
    } else if (plannedSessions === 0) {
      status = "review";
      reviewReason = "Sin sesiones planificadas esta semana.";
    } else if (daysSince !== null && daysSince > REVIEW_ACTIVITY_DAYS) {
      status = "review";
      reviewReason = `Sin actividad registrada desde hace ${daysSince} días.`;
    } else if (adherencePct !== null && adherencePct < REVIEW_ADHERENCE_PCT) {
      status = "review";
      reviewReason = `Adherencia semanal del ${adherencePct}% (${completedSessions}/${dueSessions} sesiones).`;
    } else if (pendingSessions > 0) {
      status = "watch";
      reviewReason = `Faltan ${pendingSessions} ${
        pendingSessions === 1 ? "sesión" : "sesiones"
      } por planificar esta semana.`;
    } else if (daysSince === null) {
      status = "watch";
      reviewReason = "Sin datos de última actividad registrada.";
    } else if (daysSince > RECENT_ACTIVITY_DAYS) {
      status = "watch";
      reviewReason = `Última actividad registrada hace ${daysSince} días.`;
    } else if (adherencePct === null) {
      status = "watch";
      reviewReason = "Sin sesiones vencidas todavía; adherencia pendiente de datos.";
    } else if (adherencePct < GOOD_ADHERENCE_PCT) {
      status = "watch";
      reviewReason = `Adherencia semanal del ${adherencePct}% (${completedSessions}/${dueSessions} sesiones).`;
    } else {
      status = "good";
    }

    return {
      client,
      plannedSessions,
      dueSessions,
      weeklyTarget,
      pendingSessions,
      completedSessions,
      adherencePct,
      daysSinceLastWorkout: daysSince,
      lastActivityLabel: lastActivityLabel(daysSince),
      status,
      statusLabel:
        status === "good"
          ? "Buen ritmo"
          : status === "watch"
            ? "Seguimiento recomendado"
            : "Necesita revisión",
      reviewReason,
    };
  });

  const activeClients = myClients.filter((client) => client.status === "active").length;
  const pendingSessions = clientsInsight.reduce(
    (total, insight) => total + insight.pendingSessions,
    0
  );
  const totalDueSessions = clientsInsight.reduce(
    (total, insight) => total + insight.dueSessions,
    0
  );
  const totalCompletedSessions = clientsInsight.reduce(
    (total, insight) => total + (insight.completedSessions ?? 0),
    0
  );
  const weeklyAdherence =
    totalDueSessions > 0
      ? Math.round((totalCompletedSessions / totalDueSessions) * 100)
      : null;
  const clientsNeedingReview = clientsInsight.filter(
    (insight) => insight.status === "review"
  ).length;

  const noPlanning = clientsInsight.filter(
    (insight) => insight.plannedSessions === 0 && insight.weeklyTarget > 0
  );
  const inactive = clientsInsight.filter(
    (insight) =>
      insight.daysSinceLastWorkout !== null &&
      insight.daysSinceLastWorkout > REVIEW_ACTIVITY_DAYS
  );
  const withPending = clientsInsight.filter((insight) => insight.pendingSessions > 0);
  const watchClients = clientsInsight.filter((insight) => insight.status === "watch");

  let priority: CoachPriority;

  if (myClients.length === 0) {
    priority = {
      title: "Sin clientes asignados",
      finding: "Todavía no tienes clientes asignados.",
      data: ["0 clientes activos", "0 sesiones planificadas"],
      why: "No hay datos suficientes para generar un análisis de seguimiento.",
      action: "Cuando tengas clientes, aquí aparecerá su prioridad semanal.",
      to: "/trainer/clients",
      linkLabel: "Ver clientes",
      tone: "neutral",
    };
  } else if (noPlanning.length > 0) {
    const names = noPlanning
      .slice(0, 3)
      .map((insight) => insight.client.name)
      .join(", ");
    const extra = noPlanning.length > 3 ? ` y ${noPlanning.length - 3} más` : "";
    priority = {
      title: "Clientes sin planificación semanal",
      finding:
        noPlanning.length === 1
          ? "1 cliente no tiene sesiones planificadas esta semana."
          : `${noPlanning.length} clientes no tienen sesiones planificadas esta semana.`,
      data: [
        ...noPlanning.slice(0, 3).map(
          (insight) =>
            `${insight.client.name}: 0/${insight.weeklyTarget} sesiones planificadas`
        ),
        ...(noPlanning.length > 3 ? [`y ${noPlanning.length - 3} más`] : []),
      ],
      why: "Sin sesiones en el calendario no se puede medir la adherencia ni valorar el progreso semanal.",
      action: `Planifica las sesiones de ${names}${extra} en su calendario.`,
      to: `/trainer/clients/${noPlanning[0].client.id}`,
      linkLabel: "Abrir ficha del cliente",
      tone: "warning",
    };
  } else if (inactive.length > 0) {
    priority = {
      title: "Clientes sin actividad reciente",
      finding:
        inactive.length === 1
          ? "1 cliente lleva más de 7 días sin actividad registrada."
          : `${inactive.length} clientes llevan más de 7 días sin actividad registrada.`,
      data: [
        ...inactive.slice(0, 3).map(
          (insight) =>
            `${insight.client.name}: ${insight.daysSinceLastWorkout} días sin actividad`
        ),
        ...(inactive.length > 3 ? [`y ${inactive.length - 3} más`] : []),
      ],
      why: "Puede indicar una pérdida de adherencia o que faltan registros de entrenamiento.",
      action: "Revisa su seguimiento y confirma si ha entrenado.",
      to: `/trainer/clients/${inactive[0].client.id}`,
      linkLabel: "Revisar cliente",
      tone: "warning",
    };
  } else if (pendingSessions > 0) {
    priority = {
      title: "Planificación semanal incompleta",
      finding:
        pendingSessions === 1
          ? "Falta 1 sesión por planificar esta semana."
          : `Faltan ${pendingSessions} sesiones por planificar esta semana.`,
      data: [
        ...withPending.slice(0, 3).map(
          (insight) =>
            `${insight.client.name}: ${insight.plannedSessions}/${insight.weeklyTarget} sesiones`
        ),
        ...(withPending.length > 3 ? [`y ${withPending.length - 3} más`] : []),
      ],
      why: "Completar la planificación permite medir la adherencia y evitar sesiones sueltas.",
      action: "Completa las sesiones que faltan en el calendario de tus clientes.",
      to: "/trainer/clients",
      linkLabel: "Ver clientes",
      tone: "warning",
    };
  } else if (clientsNeedingReview > 0) {
    const reviewClients = clientsInsight.filter((insight) => insight.status === "review");
    priority = {
      title: "Clientes con baja adherencia",
      finding:
        reviewClients.length === 1
          ? "1 cliente tiene una adherencia semanal baja."
          : `${reviewClients.length} clientes tienen una adherencia semanal baja.`,
      data: [
        ...reviewClients.slice(0, 3).map(
          (insight) =>
            `${insight.client.name}: ${insight.completedSessions}/${insight.dueSessions} sesiones (${insight.adherencePct}%)`
        ),
        ...(reviewClients.length > 3 ? [`y ${reviewClients.length - 3} más`] : []),
      ],
      why: `La adherencia está por debajo del ${REVIEW_ADHERENCE_PCT}% definido como umbral de revisión.`,
      action: "Revisa su planificación y las causas de las sesiones no completadas.",
      to: `/trainer/clients/${reviewClients[0].client.id}`,
      linkLabel: "Revisar cliente",
      tone: "warning",
    };
  } else if (watchClients.length > 0) {
    priority = {
      title: "Seguimiento recomendado",
      finding:
        watchClients.length === 1
          ? "1 cliente requiere seguimiento esta semana."
          : `${watchClients.length} clientes requieren seguimiento esta semana.`,
      data: [
        ...watchClients.slice(0, 3).map(
          (insight) => `${insight.client.name}: ${insight.reviewReason ?? "Revisar seguimiento"}`
        ),
        ...(watchClients.length > 3 ? [`y ${watchClients.length - 3} más`] : []),
      ],
      why: "Hay clientes con actividad no reciente o con parte de la planificación pendiente.",
      action: "Revisa su planificación y confirma su actividad.",
      to: `/trainer/clients/${watchClients[0].client.id}`,
      linkLabel: "Revisar cliente",
      tone: "warning",
    };
  } else {
    priority = {
      title: "Semana al día",
      finding: "Tus clientes tienen planificación semanal y actividad reciente.",
      data: [
        `${activeClients} clientes activos`,
        `${clientsInsight.reduce((total, insight) => total + insight.plannedSessions, 0)} sesiones planificadas`,
      ],
      why: "No se detectan tareas urgentes de planificación o seguimiento.",
      action: "Aprovecha para revisar la evolución de sus rutinas.",
      to: "/trainer/clients",
      linkLabel: "Ver clientes",
      tone: "positive",
    };
  }

  const actions: CoachAction[] = [];
  const handledClients = new Set<string>();

  for (const insight of clientsInsight) {
    if (insight.plannedSessions === 0 && insight.weeklyTarget > 0) {
      actions.push({
        id: `plan-${insight.client.id}`,
        title: `Planificar sesiones de ${insight.client.name}`,
        clientId: insight.client.id,
        clientName: insight.client.name,
        reason: "No tiene sesiones planificadas esta semana.",
        action: "Abre su ficha y asigna sesiones en el calendario.",
        priority: "high",
        to: `/trainer/clients/${insight.client.id}`,
        linkLabel: "Planificar",
      });
      handledClients.add(insight.client.id);
    }
  }

  for (const insight of clientsInsight) {
    if (handledClients.has(insight.client.id)) continue;
    if (
      insight.daysSinceLastWorkout !== null &&
      insight.daysSinceLastWorkout > REVIEW_ACTIVITY_DAYS
    ) {
      actions.push({
        id: `review-${insight.client.id}`,
        title: `Revisar seguimiento de ${insight.client.name}`,
        clientId: insight.client.id,
        clientName: insight.client.name,
        reason: `Sin actividad registrada desde hace ${insight.daysSinceLastWorkout} días.`,
        action: "Revisa su rutina y confirma si ha entrenado.",
        priority: "high",
        to: `/trainer/clients/${insight.client.id}`,
        linkLabel: "Revisar",
      });
      handledClients.add(insight.client.id);
    }
  }

  for (const insight of clientsInsight) {
    if (handledClients.has(insight.client.id)) continue;
    if (insight.status === "review") {
      actions.push({
        id: `adherence-${insight.client.id}`,
        title: `Revisar adherencia de ${insight.client.name}`,
        clientId: insight.client.id,
        clientName: insight.client.name,
        reason: `Completó ${insight.completedSessions}/${insight.dueSessions} sesiones vencidas (${insight.adherencePct}%).`,
        action: "Revisa la planificación y confirma las causas de las sesiones no completadas.",
        priority: "high",
        to: `/trainer/clients/${insight.client.id}`,
        linkLabel: "Revisar",
      });
      handledClients.add(insight.client.id);
    }
  }

  for (const insight of clientsInsight) {
    if (handledClients.has(insight.client.id)) continue;
    if (insight.pendingSessions > 0) {
      actions.push({
        id: `pending-${insight.client.id}`,
        title: `Completar planificación de ${insight.client.name}`,
        clientId: insight.client.id,
        clientName: insight.client.name,
        reason: `Faltan ${insight.pendingSessions} ${
          insight.pendingSessions === 1 ? "sesión" : "sesiones"
        } para alcanzar su objetivo semanal.`,
        action: "Añade las sesiones que faltan en su calendario.",
        priority: "medium",
        to: `/trainer/clients/${insight.client.id}`,
        linkLabel: "Completar",
      });
      handledClients.add(insight.client.id);
    }
  }

  for (const insight of clientsInsight) {
    if (handledClients.has(insight.client.id)) continue;
    if (insight.status === "watch") {
      const reason =
        insight.adherencePct !== null && insight.adherencePct < GOOD_ADHERENCE_PCT
          ? `Completó ${insight.completedSessions}/${insight.dueSessions} sesiones vencidas (${insight.adherencePct}%).`
          : insight.daysSinceLastWorkout !== null &&
              insight.daysSinceLastWorkout > RECENT_ACTIVITY_DAYS
            ? `Última actividad registrada hace ${insight.daysSinceLastWorkout} días.`
            : "Seguimiento semanal pendiente de datos.";

      actions.push({
        id: `check-${insight.client.id}`,
        title: `Revisar seguimiento de ${insight.client.name}`,
        clientId: insight.client.id,
        clientName: insight.client.name,
        reason,
        action: "Revisa su planificación y confirma su actividad.",
        priority: "medium",
        to: `/trainer/clients/${insight.client.id}`,
        linkLabel: "Revisar",
      });
      handledClients.add(insight.client.id);
    }
  }

  return {
    priority,
    indicators: {
      activeClients,
      weeklyAdherence,
      pendingSessions,
      clientsNeedingReview,
    },
    clients: clientsInsight,
    actions: actions.slice(0, 3),
    hasClients: myClients.length > 0,
  };
}
