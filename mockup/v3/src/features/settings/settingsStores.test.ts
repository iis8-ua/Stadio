import { describe, expect, it } from "vitest";
import {
  DEFAULT_WEEK,
  getGymSettings,
  getHoursForDate,
  updateGymSettings,
  validateHoliday,
  validateWeek,
  type Holiday,
} from "./gymSettings";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "./notificationSettings";
import {
  getIntegrations,
  saveIntegrationFields,
} from "./integrationSettings";
import {
  closeOtherSessions,
  closeSession,
  getActiveSessions,
  getSecuritySettings,
  recordLogin,
  updateSecuritySettings,
  validatePassword,
} from "./securitySettings";
import {
  appendAudit,
  filterAuditLog,
  getAuditLog,
} from "./auditLog";
import {
  DEFAULT_ROLES,
  getEffectivePermissions,
  getRoles,
  updateRoleConfig,
} from "./rolePermissions";

describe("configuración del gimnasio", () => {
  it("valida horarios con múltiples intervalos y evita solapes", () => {
    expect(DEFAULT_WEEK).toHaveLength(7);
    expect(validateWeek(DEFAULT_WEEK)).toBeNull();

    const overlapping = DEFAULT_WEEK.map((day, index) =>
      index === 0
        ? {
            ...day,
            intervals: [
              { open: "06:00", close: "12:00" },
              { open: "11:00", close: "18:00" },
            ],
          }
        : day
    );
    expect(validateWeek(overlapping)).toContain("solaparse");

    const invalid = DEFAULT_WEEK.map((day, index) =>
      index === 1 ? { ...day, intervals: [{ open: "20:00", close: "08:00" }] } : day
    );
    expect(validateWeek(invalid)).toContain("anterior");
  });

  it("una excepción de calendario prevalece sobre el horario semanal", () => {
    const holiday: Holiday = {
      id: "test-holiday",
      date: "2026-12-25",
      description: "Navidad",
      open: "10:00",
      close: "14:00",
      closed: false,
    };
    updateGymSettings({ holidays: [holiday] });
    const hours = getHoursForDate("2026-12-25");
    expect(hours.open).toBe("10:00");
    expect(hours.close).toBe("14:00");
    expect(getGymSettings().holidays).toHaveLength(1);
    expect(validateHoliday(holiday)).toBeNull();
  });
});

describe("preferencias de notificaciones e integraciones", () => {
  it("persiste las reglas de notificación y sus canales", () => {
    const rules = getNotificationSettings();
    const next = rules.map((rule) =>
      rule.id === "weeklySummary"
        ? { ...rule, enabled: true, channels: { ...rule.channels, inApp: false } }
        : rule
    );
    updateNotificationSettings(next);
    const saved = getNotificationSettings().find((rule) => rule.id === "weeklySummary");
    expect(saved?.enabled).toBe(true);
    expect(saved?.channels.inApp).toBe(false);
  });

  it("no marca una integración como conectada sin verificación", () => {
    saveIntegrationFields("email", {
      host: "smtp.example.com",
      port: "587",
      from: "avisos@example.com",
    });
    const email = getIntegrations().find((item) => item.id === "email");
    expect(email?.status).toBe("disconnected");
    expect(email?.fields.every((field) => field.value)).toBe(true);
  });
});

describe("seguridad y auditoría", () => {
  it("valida la política de contraseñas", () => {
    const policy = getSecuritySettings().passwordPolicy;
    expect(validatePassword("abc", policy)).toBeTruthy();
    expect(
      validatePassword("Segura123", {
        minLength: 8,
        requireMixedCase: true,
        requireNumbers: true,
        requireSymbols: false,
      })
    ).toBeNull();
    updateSecuritySettings({ autoLogoutMinutes: 15 });
    expect(getSecuritySettings().autoLogoutMinutes).toBe(15);
    recordLogin();
    expect(getSecuritySettings().lastLoginAt).toBeTruthy();
  });

  it("permite cerrar sesiones sin eliminar la actual", () => {
    closeSession("session-mobile");
    expect(getActiveSessions().some((session) => session.id === "session-mobile")).toBe(false);
    closeOtherSessions();
    expect(getActiveSessions()).toHaveLength(1);
    expect(getActiveSessions()[0].current).toBe(true);
  });

  it("registra y filtra actividad sin ofrecer edición del histórico", () => {
    appendAudit("Seguridad", "Cambio de prueba", "Política");
    const entry = getAuditLog()[0];
    expect(entry.detail).toBe("Cambio de prueba");
    expect(filterAuditLog(getAuditLog(), { action: "Seguridad" })).toHaveLength(1);
    expect(filterAuditLog(getAuditLog(), { user: "Otra persona" })).toHaveLength(0);
  });
});

describe("roles y permisos", () => {
  it("mantiene el acceso completo del administrador", () => {
    const admin = DEFAULT_ROLES.find((role) => role.id === "admin");
    expect(admin?.permissions.length).toBeGreaterThan(10);
    updateRoleConfig("admin", { permissions: [] });
    const stored = getRoles().find((role) => role.id === "admin");
    expect(stored?.permissions.length).toBe(admin?.permissions.length);
  });

  it("combina permisos del entrenador base con el perfil docente activo", () => {
    updateRoleConfig("sports_monitor", { permissions: ["deportes.crear"] });
    const permissions = getEffectivePermissions("trainer", "sports_monitor");
    expect(permissions).toContain("deportes.crear");
    expect(permissions).toContain("clientes.ver");
  });
});
