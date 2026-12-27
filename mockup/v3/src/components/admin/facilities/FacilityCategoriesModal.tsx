import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Badge } from "../../Badge";
import { Button } from "../../Button";
import { Confirmation } from "../../Confirmation";
import { Input } from "../../Input";
import { Modal } from "../../Modal";
import { useToast } from "../../../hooks/useToast";
import {
  createFacilityCategory,
  deleteFacilityCategory,
  facilityCategoryUsage,
  updateFacilityCategory,
  useFacilityCategories,
  type FacilityCategoryKind,
} from "../../../features/facilities/facilityCategories";

interface FacilityCategoriesModalProps {
  kind: FacilityCategoryKind;
  onClose: () => void;
  onCategoryDeleted?: (label: string) => void;
}

export function FacilityCategoriesModal({
  kind,
  onClose,
  onCategoryDeleted,
}: FacilityCategoriesModalProps) {
  const { notify } = useToast();
  const categories = useFacilityCategories(kind);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [editingLabel, setEditingLabel] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const noun = kind === "equipment" ? "equipo" : "espacio";
  const nounPlural = kind === "equipment" ? "equipos" : "espacios";

  const create = () => {
    const result = createFacilityCategory(kind, newName);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNewName("");
    setError("");
    notify(`Categoría "${result.label}" creada`, "success");
  };

  const startEdit = (label: string) => {
    setEditingLabel(label);
    setEditingName(label);
    setError("");
  };

  const saveEdit = () => {
    if (!editingLabel) return;
    const result = updateFacilityCategory(kind, editingLabel, editingName);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEditingLabel(null);
    setEditingName("");
    setError("");
    notify("Categoría actualizada", "success");
  };

  const requestDelete = (label: string) => {
    const usage = facilityCategoryUsage(kind, label);
    if (usage > 0) {
      setError(
        `No se puede eliminar "${label}": hay ${usage} ${usage === 1 ? `${noun} asociado` : `${nounPlural} asociados`}.`
      );
      return;
    }
    setError("");
    setDeleteTarget(label);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const result = deleteFacilityCategory(kind, deleteTarget);
    if (!result.ok) {
      setError(result.error);
      setDeleteTarget(null);
      return;
    }
    onCategoryDeleted?.(deleteTarget);
    notify("Categoría eliminada", "info");
    setDeleteTarget(null);
  };

  return (
    <>
      <Modal
        open
        onClose={onClose}
        title={kind === "equipment" ? "Categorías de equipamiento" : "Categorías de espacios"}
      >
        <div className="space-y-4">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Puedes añadir, renombrar o eliminar categorías que no tengan {nounPlural} asociados.
            Al renombrar una categoría, también se actualiza en los {nounPlural} que la usan.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={newName}
              onChange={(event) => {
                setNewName(event.target.value);
                setError("");
              }}
              placeholder="Nueva categoría"
              aria-label="Nombre de la nueva categoría"
            />
            <Button onClick={create}>CREAR</Button>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30">
              {error}
            </p>
          )}

          <div className="space-y-2">
            {categories.map((item) => {
              const usage = facilityCategoryUsage(kind, item);
              const editing = editingLabel === item;
              return (
                <div
                  key={item}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-100 p-2.5 dark:border-white/10"
                >
                  {editing ? (
                    <>
                      <Input
                        value={editingName}
                        onChange={(event) => setEditingName(event.target.value)}
                        aria-label={`Nuevo nombre para ${item}`}
                        className="min-w-[160px] flex-1"
                      />
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={saveEdit}
                        aria-label="Guardar categoría"
                      >
                        <Check size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingLabel(null);
                          setEditingName("");
                          setError("");
                        }}
                        aria-label="Cancelar edición"
                      >
                        <X size={14} />
                      </Button>
                    </>
                  ) : (
                    <>
                      <span className="min-w-[140px] flex-1 text-sm font-semibold text-stadio-black dark:text-white">
                        {item}
                      </span>
                      <Badge variant="neutral">
                        {usage} {usage === 1 ? noun : nounPlural}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(item)}
                        aria-label={`Editar ${item}`}
                      >
                        <Pencil size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => requestDelete(item)}
                        aria-label={`Eliminar ${item}`}
                        title={
                          usage > 0
                            ? `No se puede eliminar una categoría con ${nounPlural}`
                            : "Eliminar categoría"
                        }
                      >
                        <Trash2 size={14} />
                      </Button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar categoría"
        message={`¿Seguro que quieres eliminar "${deleteTarget ?? ""}"? Solo es posible si no tiene ${nounPlural} asociados.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
