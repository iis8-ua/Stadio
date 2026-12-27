import { useState } from "react";
import { Check, Info, RotateCcw, Save, ShieldCheck, Users } from "lucide-react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Card, CardBody, CardHeader } from "./Card";
import { Field, Input } from "./Input";
import { Modal } from "./Modal";
import { useToast } from "../hooks/useToast";
import {
  ACTION_LABELS,
  DEFAULT_ROLES,
  PERMISSION_MODULES,
  updateRoleConfig,
  useRoles,
  type PermissionAction,
  type RoleConfigId,
  type RolePermissionConfig,
} from "../features/settings/rolePermissions";
import { appendAudit } from "../features/settings/auditLog";
import { employees } from "../data/employees";
import { users } from "../data/users";

const ACTIONS: PermissionAction[] = ["view", "create", "edit", "delete", "manage"];

const USER_COUNTS: Record<RoleConfigId, number> = {
  admin: 1,
  trainer: employees.filter((employee) => employee.roles.includes("personal")).length,
  class_instructor: employees.filter((employee) => employee.roles.includes("class_instructor")).length,
  fitness_instructor: employees.filter((employee) => employee.roles.includes("fitness_instructor")).length,
  sports_monitor: employees.filter((employee) => employee.roles.includes("sports_monitor")).length,
  client: users.filter((user) => user.role === "client").length,
};

export function RolesPermissions() {
  const roles = useRoles();
  const { notify } = useToast();
  const [editingId, setEditingId] = useState<RoleConfigId | null>(null);
  const [draft, setDraft] = useState<{ name: string; permissions: Set<string> } | null>(null);

  const editing = roles.find((role) => role.id === editingId) ?? null;
  const locked = editing?.id === "admin";

  const openEditor = (role: RolePermissionConfig) => {
    setEditingId(role.id);
    setDraft({ name: role.name, permissions: new Set(role.permissions) });
  };

  const closeEditor = () => {
    setEditingId(null);
    setDraft(null);
  };

  const togglePermission = (id: string) => {
    if (locked) return;
    setDraft((current) => {
      if (!current) return current;
      const permissions = new Set(current.permissions);
      if (permissions.has(id)) permissions.delete(id);
      else permissions.add(id);
      return { ...current, permissions };
    });
  };

  const save = () => {
    if (!editing || !draft) return;
    updateRoleConfig(editing.id, {
      name: draft.name.trim() || editing.name,
      permissions: [...draft.permissions],
    });
    appendAudit(
      "Roles y permisos",
      `Actualización de los permisos de ${draft.name.trim() || editing.name}.`,
      editing.name
    );
    notify(`Permisos de ${draft.name.trim() || editing.name} actualizados`, "success");
    closeEditor();
  };

  const restoreDefaults = () => {
    if (!editing || locked) return;
    const original = DEFAULT_ROLES.find((role) => role.id === editing.id);
    if (!original) return;
    setDraft({ name: original.name, permissions: new Set(original.permissions) });
    notify(`Valores por defecto de ${original.name} cargados`, "info");
  };

  return (
    <>
      <Card>
        <CardHeader
          title="Roles y permisos"
          subtitle="Perfiles disponibles y acciones autorizadas por módulo"
          action={<ShieldCheck size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          <div className="rounded-xl border border-blue-200 bg-stadio-blue-bg p-3 text-xs text-stadio-blue dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
            Un empleado puede tener varios perfiles. Los permisos de sus perfiles docentes se
            combinan con el rol base de entrenador. El administrador conserva siempre el acceso completo.
          </div>

          <div className="grid gap-2 lg:grid-cols-2">
            {roles.map((role) => (
              <div key={role.id} className="rounded-xl border border-gray-100 p-4 dark:border-white/10">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                      <ShieldCheck size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-stadio-black dark:text-white">
                        {role.name}
                        {role.id === "admin" && <Badge variant="info">Protegido</Badge>}
                      </p>
                      <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">{role.description}</p>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => openEditor(role)}>
                    Editar permisos
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="neutral">{role.permissions.length} permisos</Badge>
                  <Badge variant="neutral"><Users size={11} /> {USER_COUNTS[role.id] ?? 0} usuarios</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Modal
        open={editing !== null}
        onClose={closeEditor}
        title={`Editar permisos · ${editing?.name ?? ""}`}
        size="xl"
      >
        {draft && editing && (
          <div className="space-y-5">
            <Field label="Nombre del rol">
              <Input
                value={draft.name}
                disabled={locked}
                onChange={(event) => setDraft((current) => current ? { ...current, name: event.target.value } : current)}
              />
            </Field>

            {locked && (
              <div className="flex items-start gap-2 rounded-xl border border-gray-200 bg-stadio-gray-light p-3 text-xs text-stadio-gray-dark dark:border-white/10 dark:bg-white/5 dark:text-white/60">
                <Info size={14} className="mt-0.5 shrink-0" />
                El administrador mantiene todos los permisos para no perder la capacidad de gestionar la aplicación.
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-stadio-gray dark:border-white/10">
                    <th className="py-2 pr-3 font-semibold">Módulo</th>
                    {ACTIONS.map((action) => (
                      <th key={action} className="px-2 py-2 text-center font-semibold">{ACTION_LABELS[action]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_MODULES.map((module) => (
                    <tr key={module.id} className="border-b border-gray-50 last:border-0 dark:border-white/5">
                      <td className="py-2 pr-3 font-semibold text-stadio-black dark:text-white">{module.label}</td>
                      {ACTIONS.map((action) => {
                        const permissionId = module.permissions[action];
                        if (!permissionId) {
                          return <td key={action} className="px-2 py-2 text-center text-stadio-gray/50">—</td>;
                        }
                        const checked = draft.permissions.has(permissionId);
                        return (
                          <td key={action} className="px-2 py-2 text-center">
                            <button
                              type="button"
                              disabled={locked}
                              aria-pressed={checked}
                              aria-label={`${ACTION_LABELS[action]} ${module.label}`}
                              onClick={() => togglePermission(permissionId)}
                              className={`mx-auto grid h-6 w-6 place-items-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                                checked
                                  ? "border-stadio-red bg-stadio-red text-white"
                                  : "border-gray-200 text-transparent hover:border-stadio-red dark:border-white/15"
                              }`}
                            >
                              <Check size={14} />
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={restoreDefaults}
                disabled={locked}
                className="inline-flex items-center gap-1 text-xs font-semibold text-stadio-gray-dark hover:text-stadio-red disabled:cursor-not-allowed disabled:opacity-50 dark:text-white/50"
              >
                <RotateCcw size={13} /> Restaurar por defecto
              </button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={closeEditor}>Cancelar</Button>
                <Button onClick={save} disabled={locked}><Save size={15} /> Guardar cambios</Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
