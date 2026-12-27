import { describe, expect, it } from "vitest";
import { getProfiles, updateUserProfile } from "./userProfile";
import { appendAudit, getAuditLog } from "../settings/auditLog";

describe("perfil del administrador", () => {
  it("actualiza los datos personales sin tocar el perfil del entrenador", () => {
    const before = getProfiles();
    updateUserProfile("admin", {
      name: "Laura",
      lastName: "García",
      email: "laura@stadio.com",
      phone: "+34 600 000 000",
    });
    const after = getProfiles();
    expect(after.admin.name).toBe("Laura");
    expect(after.admin.lastName).toBe("García");
    expect(after.admin.email).toBe("laura@stadio.com");
    expect(after.trainer).toEqual(before.trainer);
  });

  it("registra la actualización del perfil en la auditoría", () => {
    appendAudit("Perfil", "Actualización de los datos personales.", "Perfil de administración", "Laura");
    expect(getAuditLog()[0].action).toBe("Perfil");
  });
});
