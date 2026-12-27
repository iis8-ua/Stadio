import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createNotificationType,
  deleteNotificationType,
  findNotificationType,
  getNotificationTypes,
  notificationTypeUsage,
  resetNotificationTypes,
  updateNotificationType,
} from "./notificationTypes";
import { addBroadcast, resetBroadcasts } from "./broadcasts";

describe("tipos de notificación", () => {
  beforeEach(() => {
    resetNotificationTypes();
    resetBroadcasts();
  });
  afterEach(() => {
    resetNotificationTypes();
    resetBroadcasts();
  });

  it("parte de los tipos base y permite crear nuevos", () => {
    const defaults = getNotificationTypes();
    expect(defaults.length).toBeGreaterThanOrEqual(4);
    expect(defaults.find((type) => type.id === "info")?.name).toBe("Información");

    const result = createNotificationType("Comunicado");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.type).toMatchObject({
      name: "Comunicado",
      variant: "info",
    });
    expect(findNotificationType(result.type.id)?.name).toBe("Comunicado");
    expect(getNotificationTypes().some((type) => type.id === result.type.id)).toBe(true);

    const styled = createNotificationType("Oferta urgente", "warning");
    expect(styled.ok).toBe(true);
    if (styled.ok) {
      expect(styled.type.variant).toBe("warning");
    }
  });

  it("valida nombre obligatorio y duplicados", () => {
    expect(createNotificationType("   ").ok).toBe(false);
    expect(createNotificationType("Informacion").ok).toBe(false);

    const first = createNotificationType("Aviso especial");
    expect(first.ok).toBe(true);
    const duplicate = createNotificationType("aviso especial");
    expect(duplicate.ok).toBe(false);
  });

  it("permite renombrar tipos evitando duplicados", () => {
    const created = createNotificationType("Comunicado interno");
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const renamed = updateNotificationType(created.type.id, "Comunicado general", "success");
    expect(renamed.ok).toBe(true);
    expect(findNotificationType(created.type.id)).toMatchObject({
      name: "Comunicado general",
      variant: "success",
    });

    const duplicate = updateNotificationType(created.type.id, "Aviso");
    expect(duplicate.ok).toBe(false);
  });

  it("impide eliminar tipos con notificaciones asociadas", () => {
    const created = createNotificationType("Temporal");
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    addBroadcast({
      audienceRoles: ["client"],
      type: created.type.id,
      title: "Prueba",
      description: "Prueba",
      createdBy: "Administración",
    });

    expect(notificationTypeUsage(created.type.id)).toBe(1);
    const blocked = deleteNotificationType(created.type.id);
    expect(blocked.ok).toBe(false);

    resetBroadcasts();
    expect(notificationTypeUsage(created.type.id)).toBe(0);
    expect(deleteNotificationType(created.type.id).ok).toBe(true);
    expect(findNotificationType(created.type.id)).toBeUndefined();
  });
});
