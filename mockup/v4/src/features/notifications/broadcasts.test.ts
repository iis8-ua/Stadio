import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  addBroadcast,
  countBroadcastReads,
  deleteBroadcast,
  getBroadcastState,
  getBroadcastsForViewer,
  markAllBroadcastsRead,
  markBroadcastRead,
  markBroadcastUnread,
  resetBroadcasts,
} from "./broadcasts";

describe("notificaciones creadas desde administración", () => {
  beforeEach(() => resetBroadcasts());
  afterEach(() => resetBroadcasts());

  it("envía una notificación solo a los roles seleccionados", () => {
    addBroadcast({
      id: "broadcast-1",
      audienceRoles: ["client", "maintenance"],
      type: "warning",
      title: "Cierre de vestuarios",
      description: "Los vestuarios cerrarán a las 21:00 por mantenimiento.",
      createdBy: "Administración",
    });

    const client = getBroadcastsForViewer("client", "c1");
    const maintenance = getBroadcastsForViewer("maintenance", "emp13");
    const trainer = getBroadcastsForViewer("trainer", "emp7");
    const admin = getBroadcastsForViewer("admin", "admin");

    expect(client).toHaveLength(1);
    expect(client[0]).toMatchObject({
      id: "broadcast-1",
      title: "Cierre de vestuarios",
      type: "warning",
      read: false,
    });
    expect(maintenance).toHaveLength(1);
    expect(trainer).toHaveLength(0);
    expect(admin).toHaveLength(0);
  });

  it("permite enviar a todos los roles", () => {
    addBroadcast({
      id: "broadcast-all",
      audienceRoles: ["client", "trainer", "maintenance", "admin", "reception"],
      type: "info",
      title: "Aviso general",
      description: "El club abrirá mañana a las 8:00.",
      createdBy: "Administración",
    });

    expect(getBroadcastsForViewer("client", "c1")).toHaveLength(1);
    expect(getBroadcastsForViewer("trainer", "emp7")).toHaveLength(1);
    expect(getBroadcastsForViewer("maintenance", "emp13")).toHaveLength(1);
    expect(getBroadcastsForViewer("admin", "admin")).toHaveLength(1);
    expect(getBroadcastsForViewer("reception", "emp12")).toHaveLength(1);
  });

  it("mantiene el estado de lectura independiente por usuario", () => {
    addBroadcast({
      id: "broadcast-read",
      audienceRoles: ["client", "trainer"],
      type: "success",
      title: "Nueva rutina disponible",
      description: "Tu entrenador ha publicado una rutina nueva.",
      createdBy: "Administración",
    });

    markBroadcastRead("broadcast-read", "client", "c1");
    expect(getBroadcastsForViewer("client", "c1")[0]?.read).toBe(true);
    expect(getBroadcastsForViewer("client", "c2")[0]?.read).toBe(false);
    expect(getBroadcastsForViewer("trainer", "emp7")[0]?.read).toBe(false);
    expect(countBroadcastReads("broadcast-read")).toBe(1);

    markBroadcastUnread("broadcast-read", "client", "c1");
    expect(getBroadcastsForViewer("client", "c1")[0]?.read).toBe(false);

    markAllBroadcastsRead("client", "c2");
    expect(getBroadcastsForViewer("client", "c2")[0]?.read).toBe(true);
    expect(getBroadcastsForViewer("client", "c1")[0]?.read).toBe(false);
  });

  it("elimina una notificación para todos los destinatarios y limpia lecturas", () => {
    addBroadcast({
      id: "broadcast-delete",
      audienceRoles: ["client"],
      type: "info",
      title: "Temporal",
      description: "Mensaje temporal",
      createdBy: "Administración",
    });
    markBroadcastRead("broadcast-delete", "client", "c1");

    deleteBroadcast("broadcast-delete");

    expect(getBroadcastsForViewer("client", "c1")).toHaveLength(0);
    expect(getBroadcastState().readBy).toEqual({});
  });

  it("filtra por tipo de entrenador cuando se indica", () => {
    addBroadcast({
      id: "broadcast-trainer-profile",
      audienceRoles: ["trainer"],
      trainerProfiles: ["personal"],
      type: "info",
      title: "Nueva herramienta para entrenadores personales",
      description: "Solo para entrenadores personales.",
      createdBy: "Administración",
    });

    expect(getBroadcastsForViewer("trainer", "emp7", "personal")).toHaveLength(1);
    expect(getBroadcastsForViewer("trainer", "emp3", "class_instructor")).toHaveLength(0);
    expect(getBroadcastsForViewer("trainer", "emp10", "sports_monitor")).toHaveLength(0);
    expect(getBroadcastsForViewer("client", "c1", null)).toHaveLength(0);

    addBroadcast({
      id: "broadcast-trainer-all",
      audienceRoles: ["trainer"],
      type: "warning",
      title: "Aviso para todos los entrenadores",
      description: "Para cualquier perfil docente.",
      createdBy: "Administración",
    });

    expect(getBroadcastsForViewer("trainer", "emp3", "class_instructor")).toHaveLength(1);
    expect(getBroadcastsForViewer("trainer", "emp7", "personal")).toHaveLength(2);
  });

  it("ordena las notificaciones de la más reciente a la más antigua", () => {
    addBroadcast({
      id: "broadcast-old",
      audienceRoles: ["client"],
      type: "info",
      title: "Antigua",
      description: "Antigua",
      createdAt: "2026-12-20T10:00:00.000Z",
      createdBy: "Administración",
    });
    addBroadcast({
      id: "broadcast-new",
      audienceRoles: ["client"],
      type: "info",
      title: "Nueva",
      description: "Nueva",
      createdAt: "2026-12-22T10:00:00.000Z",
      createdBy: "Administración",
    });

    expect(getBroadcastsForViewer("client", "c1").map((item) => item.id)).toEqual([
      "broadcast-new",
      "broadcast-old",
    ]);
  });
});
