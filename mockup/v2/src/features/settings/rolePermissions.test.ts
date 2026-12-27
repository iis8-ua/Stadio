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
