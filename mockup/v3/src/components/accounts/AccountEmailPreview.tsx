import { useState } from "react";
import { Eye } from "lucide-react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { Card, CardBody, CardHeader } from "../Card";
import { Modal } from "../Modal";
import {
  useAccountEmails,
  type AccountEmail,
} from "../../features/accounts/accountEmails";

function formatSentAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AccountEmailPreviewModal({
  email,
  onClose,
}: {
  email: AccountEmail | null;
  onClose: () => void;
}) {
  return (
    <Modal open={email !== null} onClose={onClose} title="Correo de acceso enviado">
      {email && (
        <div className="space-y-4">
          <div className="space-y-1 rounded-xl border border-gray-100 p-3 text-xs dark:border-white/10">
            <p className="text-stadio-gray dark:text-white/50">
              <span className="font-bold text-stadio-gray-dark dark:text-white/70">Para:</span>{" "}
              {email.to}
            </p>
            <p className="text-stadio-gray dark:text-white/50">
              <span className="font-bold text-stadio-gray-dark dark:text-white/70">Asunto:</span>{" "}
              {email.subject}
            </p>
            <p className="text-stadio-gray dark:text-white/50">
              <span className="font-bold text-stadio-gray-dark dark:text-white/70">Portal:</span>{" "}
              {email.portal}
            </p>
          </div>

          <div className="rounded-xl bg-stadio-gray-light p-4 text-sm leading-relaxed text-stadio-gray-dark dark:bg-white/5 dark:text-white/70">
            <p className="whitespace-pre-wrap">{email.body}</p>
          </div>

          <div className="flex justify-end">
            <Button onClick={onClose}>Cerrar</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function AccountEmailsOutbox() {
  const emails = useAccountEmails();
  const [selected, setSelected] = useState<AccountEmail | null>(null);

  return (
    <>
      <Card>
        <CardHeader
          title="CORREOS DE ACCESO ENVIADOS"
          subtitle="Bandeja de los correos de nuevas altas de usuarios"
          action={<Badge variant="neutral">{emails.length}</Badge>}
        />
        <CardBody className="space-y-2">
          {emails.length === 0 ? (
            <p className="rounded-xl border border-gray-100 p-4 text-sm text-stadio-gray dark:border-white/10 dark:text-white/50">
              Todavía no se ha enviado ningún correo de alta.
            </p>
          ) : (
            emails.map((email) => (
              <div
                key={email.id}
                className="flex flex-col gap-2 rounded-xl border border-gray-100 p-3 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-stadio-black dark:text-white">
                    {email.name}
                    <Badge variant={email.kind === "client" ? "success" : "neutral"}>
                      {email.kind === "client" ? "Cliente" : "Empleado"}
                    </Badge>
                  </p>
                  <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                    {email.to} · {formatSentAt(email.createdAt)}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-stadio-gray-dark dark:text-white/60">
                    {email.subject}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => setSelected(email)}>
                  <Eye size={14} /> Ver correo
                </Button>
              </div>
            ))
          )}
        </CardBody>
      </Card>

      <AccountEmailPreviewModal email={selected} onClose={() => setSelected(null)} />
    </>
  );
}
