import { useState } from "react";
import { History } from "lucide-react";
import { Badge } from "../Badge";
import { Card, CardBody, CardHeader } from "../Card";
import { EmptyState } from "../EmptyState";
import { Field, Input, Select } from "../Input";
import { Pagination } from "../Pagination";
import {
  auditUsers,
  filterAuditLog,
  useAuditLog,
  type AuditFilters,
} from "../../features/settings/auditLog";

const ACTIONS = [
  "Datos del gimnasio",
  "Horarios y calendario",
  "Notificaciones",
  "Integraciones",
  "Seguridad",
  "Roles y permisos",
  "Preferencias",
  "Perfil",
  "Clientes",
  "Empleados",
  "Clases",
  "Deportes",
  "Reservas",
  "Instalaciones",
  "Incidencias",
  "Promociones",
];

function dateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAGE_SIZE = 10;

export function AuditLogPanel() {
  const entries = useAuditLog();
  const [filters, setFilters] = useState<AuditFilters>({
    user: "all",
    action: "all",
    from: "",
    to: "",
  });
  const [page, setPage] = useState(1);
  const visible = filterAuditLog(entries, filters);
  const users = auditUsers(entries);
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const updateFilters = (patch: Partial<AuditFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  return (
    <Card>
      <CardHeader
        title="Registro de actividad"
        subtitle="Historial inmutable de acciones administrativas"
        action={<History size={18} className="text-stadio-gray" />}
      />
      <CardBody className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Field label="Usuario">
            <Select
              value={filters.user ?? "all"}
              onChange={(event) => updateFilters({ user: event.target.value })}
            >
              <option value="all">Todos</option>
              {users.map((user) => <option key={user} value={user}>{user}</option>)}
            </Select>
          </Field>
          <Field label="Tipo de acción">
            <Select
              value={filters.action ?? "all"}
              onChange={(event) => updateFilters({ action: event.target.value })}
            >
              <option value="all">Todas</option>
              {ACTIONS.map((action) => <option key={action} value={action}>{action}</option>)}
            </Select>
          </Field>
          <Field label="Desde">
            <Input
              type="date"
              value={filters.from ?? ""}
              onChange={(event) => updateFilters({ from: event.target.value })}
            />
          </Field>
          <Field label="Hasta">
            <Input
              type="date"
              value={filters.to ?? ""}
              onChange={(event) => updateFilters({ to: event.target.value })}
            />
          </Field>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            title="Sin actividad registrada"
            message={entries.length === 0 ? "Los cambios administrativos aparecerán aquí." : "No hay entradas con los filtros seleccionados."}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-stadio-gray dark:border-white/10">
                    <th className="py-2 pr-3 font-semibold">Fecha</th>
                    <th className="py-2 pr-3 font-semibold">Usuario</th>
                    <th className="py-2 pr-3 font-semibold">Acción</th>
                    <th className="py-2 pr-3 font-semibold">Elemento</th>
                    <th className="py-2 font-semibold">Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((entry) => (
                    <tr key={entry.id} className="border-b border-gray-50 last:border-0 dark:border-white/5">
                      <td className="whitespace-nowrap py-2 pr-3 text-stadio-gray">{dateTime(entry.at)}</td>
                      <td className="py-2 pr-3 font-semibold text-stadio-black dark:text-white">{entry.user}</td>
                      <td className="py-2 pr-3"><Badge variant="neutral">{entry.action}</Badge></td>
                      <td className="py-2 pr-3 text-stadio-gray-dark dark:text-white/70">{entry.entity}</td>
                      <td className="py-2 text-stadio-gray-dark dark:text-white/60">{entry.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </CardBody>
    </Card>
  );
}
