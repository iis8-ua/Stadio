import { describe, expect, it } from "vitest";
import { DEFAULT_ROLES, PERMISSIONS, PERMISSION_GROUPS } from "./rolePermissions";

describe("quota permissions", () => {
  it("ya no expone permisos ni grupos de cuotas", () => {
    expect(PERMISSIONS.some((permission) => permission.id.startsWith("cuotas."))).toBe(false);
    expect(PERMISSION_GROUPS).not.toContain("Cuotas");
    expect(
      DEFAULT_ROLES.every((role) =>
        role.permissions.every((permission) => !permission.startsWith("cuotas."))
      )
    ).toBe(true);
  });
});

describe("rol de recepción", () => {
  it("tiene permisos de gestión diaria sin promociones, configuración ni instalaciones", () => {
    const reception = DEFAULT_ROLES.find((role) => role.id === "reception");
    expect(reception).toBeTruthy();
    const permissions = new Set(reception!.permissions);

    expect(permissions.has("clientes.ver")).toBe(true);
    expect(permissions.has("clientes.gestionar")).toBe(true);
    expect(permissions.has("empleados.gestionar")).toBe(true);
    expect(permissions.has("clases.gestionar")).toBe(true);
    expect(permissions.has("reservas.gestionar")).toBe(true);
    expect(permissions.has("deportes.ver_reservas")).toBe(true);
    expect(permissions.has("notificaciones.ver")).toBe(true);
    expect(permissions.has("notificaciones.gestionar")).toBe(true);

    expect(permissions.has("promociones.ver")).toBe(false);
    expect(permissions.has("instalaciones.ver")).toBe(false);
    expect(permissions.has("sala.gestionar")).toBe(false);
    expect(permissions.has("configuracion.ver")).toBe(false);
    expect(permissions.has("config.editar")).toBe(false);
    expect(permissions.has("roles.gestionar")).toBe(false);
  });
});
