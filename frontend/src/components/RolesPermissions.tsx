import { useState } from 'react'
import { Check, RotateCcw, Save, ShieldCheck } from 'lucide-react'
import { ApiError } from '../api/client'
import { Badge } from './Badge'
import { Button } from './Button'
import { Card, CardBody, CardHeader } from './Card'
import { Field, Input } from './Input'
import { Modal } from './Modal'
import { useToast } from '../hooks/useToast'
import {
  ACTION_LABELS,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_MODULES,
  ROLE_METADATA,
  type PermissionAction,
  type RoleConfigId,
  type RolePermissionConfig,
} from '../features/settings/permissionsCatalog'

const ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete', 'manage']

interface RolesPermissionsProps {
  roles: RolePermissionConfig[]
  onSaveRole?: (
    role: RoleConfigId,
    payload: { name: string; permissions: string[] },
  ) => void | Promise<void>
}

export function RolesPermissions({ roles, onSaveRole }: RolesPermissionsProps) {
  const { notify } = useToast()
  const [editingId, setEditingId] = useState<RoleConfigId | null>(null)
  const [draft, setDraft] = useState<{ name: string; permissions: Set<string> } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const editing = roles.find((role) => role.id === editingId) ?? null
  const locked = editing?.id === 'admin'

  const openEditor = (role: RolePermissionConfig) => {
    setEditingId(role.id)
    setDraft({ name: role.name, permissions: new Set(role.permissions) })
    setSaveError(null)
  }

  const closeEditor = () => {
    setEditingId(null)
    setDraft(null)
    setSaveError(null)
  }

  const togglePermission = (id: string) => {
    if (locked) return
    setDraft((current) => {
      if (!current) return current
      const permissions = new Set(current.permissions)
      if (permissions.has(id)) permissions.delete(id)
      else permissions.add(id)
      return { ...current, permissions }
    })
  }

  const save = async () => {
    if (!editing || !draft) return
    const name = draft.name.trim() || editing.name
    const payload = { name, permissions: [...draft.permissions] }
    setIsSaving(true)
    setSaveError(null)

    try {
      await onSaveRole?.(editing.id, payload)
      notify(`Permisos de ${name} actualizados`, 'success')
      closeEditor()
    } catch (error) {
      const message =
        error instanceof ApiError
          ? (error.errors?.roles?.[0] ?? error.message)
          : 'No se han podido guardar los permisos.'
      setSaveError(message)
      notify(message, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  const restoreDefaults = () => {
    if (!editing || locked) return
    const original = ROLE_METADATA[editing.id]
    if (!original) return
    setDraft({
      name: original.name,
      permissions: new Set(DEFAULT_ROLE_PERMISSIONS[editing.id] ?? []),
    })
    notify(`Valores por defecto de ${original.name} cargados`, 'info')
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Roles y permisos"
          subtitle="Perfiles disponibles y acciones autorizadas por módulo"
          action={<ShieldCheck size={18} className="text-stadio-gray" />}
        />
        <CardBody className="space-y-3">
          <div className="grid gap-2 lg:grid-cols-2">
            {roles.map((role) => (
              <div
                key={role.id}
                className="rounded-xl border border-gray-100 p-4 dark:border-white/10"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-stadio-red/10 text-stadio-red">
                      <ShieldCheck size={16} />
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-stadio-black dark:text-white">
                        {role.name}
                      </p>
                      <p className="mt-0.5 text-xs text-stadio-gray dark:text-white/50">
                        {role.description}
                      </p>
                    </div>
                  </div>
                  {role.id !== 'admin' && (
                    <Button variant="secondary" size="sm" onClick={() => openEditor(role)}>
                      Editar permisos
                    </Button>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge variant="neutral">{role.permissions.length} permisos</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <Modal
        open={editing !== null}
        onClose={closeEditor}
        title={`Editar permisos · ${editing?.name ?? ''}`}
        size="xl"
      >
        {draft && editing && (
          <div className="space-y-5">
            <Field label="Nombre del rol">
              <Input
                value={draft.name}
                disabled={locked}
                onChange={(event) =>
                  setDraft((current) =>
                    current ? { ...current, name: event.target.value } : current,
                  )
                }
              />
            </Field>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-100 text-stadio-gray dark:border-white/10">
                    <th className="py-2 pr-3 font-semibold">Módulo</th>
                    {ACTIONS.map((action) => (
                      <th key={action} className="px-2 py-2 text-center font-semibold">
                        {ACTION_LABELS[action]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERMISSION_MODULES.map((module) => (
                    <tr
                      key={module.id}
                      className="border-b border-gray-50 last:border-0 dark:border-white/5"
                    >
                      <td className="py-2 pr-3 font-semibold text-stadio-black dark:text-white">
                        {module.label}
                      </td>
                      {ACTIONS.map((action) => {
                        const permissionId = module.permissions[action]
                        if (!permissionId) {
                          return (
                            <td
                              key={action}
                              className="px-2 py-2 text-center text-stadio-gray/50"
                            >
                              —
                            </td>
                          )
                        }
                        const checked = draft.permissions.has(permissionId)
                        return (
                          <td key={action} className="px-2 py-2 text-center">
                            <button
                              type="button"
                              disabled={locked || isSaving}
                              aria-pressed={checked}
                              aria-label={`${ACTION_LABELS[action]} ${module.label}`}
                              onClick={() => togglePermission(permissionId)}
                              className={`mx-auto grid h-6 w-6 place-items-center rounded-md border transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                                checked
                                  ? 'border-stadio-red bg-stadio-red text-white'
                                  : 'border-gray-200 text-transparent hover:border-stadio-red dark:border-white/15'
                              }`}
                            >
                              <Check size={14} />
                            </button>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {saveError && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30"
              >
                {saveError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={restoreDefaults}
                disabled={locked || isSaving}
                className="inline-flex items-center gap-1 text-xs font-semibold text-stadio-gray-dark hover:text-stadio-red disabled:cursor-not-allowed disabled:opacity-50 dark:text-white/50"
              >
                <RotateCcw size={13} /> Restaurar por defecto
              </button>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={closeEditor} disabled={isSaving}>
                  Cancelar
                </Button>
                <Button onClick={() => void save()} disabled={locked || isSaving}>
                  <Save size={15} /> Guardar cambios
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
