import { describe, expect, it } from "vitest";
import {
  createAccount,
  findAccountByEmail,
  findAccountByRef,
  resetAccountPassword,
  updateAccountStatusByRef,
  verifyAccount,
} from "./accountsStore";
import { buildAccountEmail } from "./accountEmails";

let counter = 0;
function uniqueEmail(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}@stadio.test`;
}

describe("cuentas de usuario de la demo", () => {
  it("crea una cuenta, normaliza el email y valida la contraseña temporal", async () => {
    const email = uniqueEmail("Cliente");
    const created = await createAccount({
      email: `  ${email.toUpperCase()}  `,
      name: "Cliente Prueba",
      kind: "client",
      refId: "client-test-1",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    expect(created.account.email).toBe(email.toLowerCase());
    expect(created.temporaryPassword.length).toBeGreaterThanOrEqual(8);
    expect(findAccountByEmail(email)?.kind).toBe("client");
    expect(findAccountByRef("client", "client-test-1")?.email).toBe(email.toLowerCase());

    const wrong = await verifyAccount(email, "contraseña-incorrecta");
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.code).toBe("invalid_password");

    const ok = await verifyAccount(email, created.temporaryPassword);
    expect(ok.ok).toBe(true);
  });

  it("rechaza emails inválidos, duplicados y cuentas repetidas para un mismo usuario", async () => {
    const invalid = await createAccount({
      email: "no-es-un-email",
      name: "Sin email",
      kind: "client",
      refId: "client-test-invalid",
    });
    expect(invalid.ok).toBe(false);

    const email = uniqueEmail("empleado");
    const first = await createAccount({
      email,
      name: "Empleado Prueba",
      kind: "employee",
      refId: "employee-test-1",
    });
    expect(first.ok).toBe(true);

    const duplicateEmail = await createAccount({
      email,
      name: "Otro",
      kind: "employee",
      refId: "employee-test-2",
    });
    expect(duplicateEmail.ok).toBe(false);

    const duplicateRef = await createAccount({
      email: uniqueEmail("empleado-2"),
      name: "Empleado Prueba",
      kind: "employee",
      refId: "employee-test-1",
    });
    expect(duplicateRef.ok).toBe(false);
  });

  it("desactiva una cuenta y permite regenerar la contraseña temporal", async () => {
    const email = uniqueEmail("reset");
    const created = await createAccount({
      email,
      name: "Reset Prueba",
      kind: "client",
      refId: "client-test-reset",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const newPassword = await resetAccountPassword(email);
    expect(newPassword).toBeTruthy();
    const oldPassword = await verifyAccount(email, created.temporaryPassword);
    expect(oldPassword.ok).toBe(false);
    const ok = await verifyAccount(email, newPassword!);
    expect(ok.ok).toBe(true);

    updateAccountStatusByRef("client", "client-test-reset", "inactive");
    const inactive = await verifyAccount(email, newPassword!);
    expect(inactive.ok).toBe(false);
    if (!inactive.ok) expect(inactive.code).toBe("inactive");
  });

  it("genera el correo de bienvenida con las credenciales de acceso", async () => {
    const email = uniqueEmail("correo");
    const created = await createAccount({
      email,
      name: "Correo Prueba",
      kind: "employee",
      refId: "employee-test-mail",
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const mail = buildAccountEmail({
      account: created.account,
      temporaryPassword: created.temporaryPassword,
      portal: "Portal de entrenador · Entrenador personal",
    });
    expect(mail.to).toBe(email);
    expect(mail.body).toContain(email);
    expect(mail.body).toContain(created.temporaryPassword);
    expect(mail.body).toContain("Portal de entrenador");
  });
});
