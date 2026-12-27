import { useState } from "react";
import { KeyRound, RefreshCw } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { useToast } from "../../hooks/useToast";
import { appendAudit } from "../../features/settings/auditLog";
import {
  resetAccountPassword,
  useAccounts,
  type AccountKind,
} from "../../features/accounts/accountsStore";
import {
  buildAccountEmail,
  recordAccountEmail,
  type AccountEmail,
} from "../../features/accounts/accountEmails";
import { AccountEmailPreviewModal } from "./AccountEmailPreview";

export function AccountAccessCard({
  kind,
  refId,
  name,
}: {
  kind: AccountKind;
  refId: string;
  name: string;
}) {
  const { notify } = useToast();
  const accounts = useAccounts();
  const account = accounts.find((item) => item.kind === kind && item.refId === refId);
  const [lastEmail, setLastEmail] = useState<AccountEmail | null>(null);

  const resend = async () => {
    if (!account) return;
    const temporaryPassword = await resetAccountPassword(account.email);
    if (!temporaryPassword) {
      notify("No se ha podido regenerar la contraseña temporal", "error");
      return;
    }
    const mail = buildAccountEmail({
      account,
      temporaryPassword,
      portal: kind === "client" ? "App de socios de STADIO" : "Portal de entrenador",
    });
    recordAccountEmail(mail);
    setLastEmail(mail);
    appendAudit(
      kind === "client" ? "Clientes" : "Empleados",
      `Correo de acceso reenviado a ${account.email}.`,
      name
    );
    notify("Correo de acceso reenviado", "success");
  };

  return (
    <>
      <Card>
        <CardHeader
          title="CUENTA DE ACCESO"
          subtitle="Credenciales para iniciar sesión en la aplicación"
          action={<KeyRound size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          {account ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <div>
                  <p className="text-sm font-bold text-stadio-black dark:text-white">
                    {account.email}
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                    Cuenta creada el{" "}
                    {new Date(account.createdAt).toLocaleDateString("es-ES")}
                  </p>
                </div>
                <Badge variant={account.status === "active" ? "success" : "neutral"} dot>
                  {account.status === "active" ? "Activa" : "Inactiva"}
                </Badge>
              </div>
              <Button variant="secondary" size="sm" onClick={() => void resend()}>
                <RefreshCw size={14} /> Reenviar correo
              </Button>
            </>
          ) : (
            <p className="rounded-xl border border-gray-100 p-3 text-xs text-stadio-gray dark:border-white/10 dark:text-white/50">
              Este usuario todavía no tiene una cuenta de acceso creada en la demo.
            </p>
          )}
        </CardBody>
      </Card>

      <AccountEmailPreviewModal email={lastEmail} onClose={() => setLastEmail(null)} />
    </>
  );
}
