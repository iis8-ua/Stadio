import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  addBroadcast,
  getBroadcastsForViewer,
  resetBroadcasts,
} from "./broadcasts";
import {
  archiveRoleInboxItem,
  getRoleInboxItems,
  markAllRoleInboxRead,
  markRoleInboxItemRead,
  markRoleInboxItemUnread,
  removeRoleInboxItem,
  resetRoleInbox,
  restoreRoleInboxItem,
} from "./roleInbox";
import { resetNotificationTypes } from "./notificationTypes";

describe("bandeja por rol", () => {
  beforeEach(() => {
    resetRoleInbox();
    resetBroadcasts();
    resetNotificationTypes();
  });
  afterEach(() => {
    resetRoleInbox();
    resetBroadcasts();
    resetNotificationTypes();
  });

  it("adapta el cliente a avisos personales, incidencias visibles y comunicados", () => {
    addBroadcast({
      id: "broadcast-client",
      audienceRoles: ["client"],
      type: "info",
      title: "Aviso para clientes",
      description: "Contenido para clientes",
      createdBy: "Administración",
    });

    const clientItems = getRoleInboxItems("client", "c1");
    const ids = clientItems.map((item) => item.id);
    expect(ids).toContain("broadcast-client");
    expect(ids).toContain("n2");
    expect(ids).toContain("incident-i2");
    expect(ids).toContain("incident-i4");
    expect(ids).not.toContain("incident-i1");
    expect(
      clientItems.find((item) => item.id === "broadcast-client")
    ).toMatchObject({
      category: "announcements",
      typeLabel: "Información",
      read: false,
    });
    expect(getRoleInboxItems("trainer", "emp7", "personal").some((item) => item.id === "broadcast-client")).toBe(false);
  });

  it("filtra comunicados de entrenadores por su perfil docente", () => {
    addBroadcast({
      audienceRoles: ["trainer"],
      trainerProfiles: ["personal"],
      type: "warning",
      title: "Solo entrenadores personales",
      description: "Contenido",
      createdBy: "Administración",
    });
    addBroadcast({
      audienceRoles: ["trainer"],
      type: "info",
      title: "Todos los entrenadores",
      description: "Contenido",
      createdBy: "Administración",
    });

    const personal = getRoleInboxItems("trainer", "emp7", "personal");
    const classInstructor = getRoleInboxItems("trainer", "emp3", "class_instructor");
    expect(personal.some((item) => item.title === "Solo entrenadores personales")).toBe(true);
    expect(personal.some((item) => item.title === "Todos los entrenadores")).toBe(true);
    expect(classInstructor.some((item) => item.title === "Solo entrenadores personales")).toBe(false);
    expect(classInstructor.some((item) => item.title === "Todos los entrenadores")).toBe(true);
  });

  it("muestra a mantenimiento incidencias y comunicados, sin avisos de clases", () => {
    addBroadcast({
      audienceRoles: ["maintenance"],
      type: "warning",
      title: "Cierre de sala técnica",
      description: "Contenido",
      createdBy: "Administración",
    });

    const items = getRoleInboxItems("maintenance", "emp13", null);
    expect(items.some((item) => item.title === "Cierre de sala técnica")).toBe(true);
    expect(items.some((item) => item.id === "incident-i2")).toBe(true);
    expect(items.some((item) => item.id === "n2")).toBe(false);
    expect(items.find((item) => item.id === "incident-i2")?.link).toBe(
      "/maintenance/incidents"
    );
  });

  it("permite marcar leídas, archivar, restaurar y eliminar por usuario", () => {
    markRoleInboxItemRead("n2", "client", "c1");
    expect(getRoleInboxItems("client", "c1").find((item) => item.id === "n2")?.read).toBe(true);
    expect(getRoleInboxItems("client", "c2").find((item) => item.id === "n2")?.read).toBe(false);

    markRoleInboxItemUnread("n2", "client", "c1");
    expect(getRoleInboxItems("client", "c1").find((item) => item.id === "n2")?.read).toBe(false);

    archiveRoleInboxItem("n2", "client", "c1");
    expect(getRoleInboxItems("client", "c1").find((item) => item.id === "n2")?.archived).toBe(true);
    restoreRoleInboxItem("n2", "client", "c1");
    expect(getRoleInboxItems("client", "c1").find((item) => item.id === "n2")?.archived).toBe(false);

    removeRoleInboxItem("n2", "client", "c1");
    expect(getRoleInboxItems("client", "c1").some((item) => item.id === "n2")).toBe(false);
  });

  it("marca todas como leídas incluyendo los comunicados", () => {
    addBroadcast({
      audienceRoles: ["client"],
      type: "info",
      title: "Comunicado",
      description: "Contenido",
      createdBy: "Administración",
    });

    markAllRoleInboxRead("client", "c1");
    const items = getRoleInboxItems("client", "c1");
    expect(items.every((item) => item.read)).toBe(true);
    expect(getBroadcastsForViewer("client", "c1")[0]?.read).toBe(true);
  });
});
