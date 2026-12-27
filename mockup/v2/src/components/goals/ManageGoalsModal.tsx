import { useState } from "react";
import { Plus, Target } from "lucide-react";
import { Modal } from "../Modal";
import { Button } from "../Button";
import { EmptyState } from "../EmptyState";
import { Confirmation } from "../Confirmation";
import { GoalForm } from "./GoalForm";
import { GoalCard } from "./GoalCard";
import { useToast } from "../../hooks/useToast";
import { computeGoalProgress, type Goal, type GoalProgress } from "../../features/goals/goals";
import type { FinishedTraining } from "../../features/training/trainingHistory";

type Filter = "all" | "active" | "completed";

interface ManageGoalsModalProps {
  open: boolean;
  goals: Goal[];
  workouts: FinishedTraining[];
  currentWeight: number;
  onClose: () => void;
  onCreate: (goal: Goal) => void;
  onUpdate: (goal: Goal) => void;
  onDelete: (goal: Goal) => void;
}

export function ManageGoalsModal({
  open,
  goals,
  workouts,
  currentWeight,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: ManageGoalsModalProps) {
  const { notify } = useToast();
  const [view, setView] = useState<"list" | "form">("list");
  const [editing, setEditing] = useState<Goal | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [formDirty, setFormDirty] = useState(false);

  const progressOf = (goal: Goal): GoalProgress | null => computeGoalProgress(goal, workouts, currentWeight);
  const isCompleted = (goal: Goal) => (progressOf(goal)?.pct ?? 0) >= 100;
  const activeCount = goals.filter((g) => !isCompleted(g)).length;

  const filtered = goals.filter((g) => {
    if (filter === "completed") return isCompleted(g);
    if (filter === "active") return !isCompleted(g);
    return true;
  });

  const resetAndClose = () => {
    setView("list");
    setEditing(null);
    setFilter("all");
    setFormDirty(false);
    onClose();
  };

  const handleClose = () => {
    // Si hay un diálogo abierto, que lo gestione el propio diálogo.
    if (deleteTarget || confirmDiscard) return;
    if (view === "form" && formDirty) {
      setConfirmDiscard(true);
      return;
    }
    resetAndClose();
  };

  const backToList = () => {
    setView("list");
    setEditing(null);
    setFormDirty(false);
  };

  const startCreate = () => {
    setEditing(null);
    setFormDirty(false);
    setView("form");
  };

  const startEdit = (goal: Goal) => {
    setEditing(goal);
    setFormDirty(false);
    setView("form");
  };

  const submit = (goal: Goal) => {
    if (editing) {
      onUpdate(goal);
      notify("Objetivo actualizado");
    } else {
      onCreate(goal);
      notify("Objetivo creado");
    }
    backToList();
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    onDelete(deleteTarget);
    notify("Objetivo eliminado", "info");
    setDeleteTarget(null);
    backToList();
  };

  const filterOptions: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: "Todos", count: goals.length },
    { id: "active", label: "En curso", count: activeCount },
    { id: "completed", label: "Completados", count: goals.length - activeCount },
  ];

  return (
    <Modal open={open} onClose={handleClose} title="Mis objetivos">
      {view === "form" ? (
        <div>
          <p className="mb-3 text-sm text-stadio-gray dark:text-white/50">
            {editing ? "Edita los datos del objetivo." : "Define tus metas y sigue tu evolución."}
          </p>
          <GoalForm
            key={editing?.id ?? "new"}
            initial={editing ?? undefined}
            existingGoals={goals}
            onSubmit={submit}
            onCancel={() => { if (formDirty) setConfirmDiscard(true); else backToList(); }}
            onDirtyChange={setFormDirty}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-stadio-gray dark:text-white/50">Define tus metas y sigue tu evolución.</p>
            <Button size="sm" onClick={startCreate}>
              <Plus size={16} /> Crear objetivo
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
              <Target size={14} className="text-stadio-red" /> {activeCount} {activeCount === 1 ? "objetivo activo" : "objetivos activos"}
            </span>
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-stadio-gray-light/60 p-1 dark:border-white/10 dark:bg-stadio-black">
              {filterOptions.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    filter === f.id
                      ? "bg-stadio-red text-white"
                      : "text-stadio-gray-dark hover:bg-white dark:text-white/60 dark:hover:bg-white/10"
                  }`}
                >
                  {f.label} ({f.count})
                </button>
              ))}
            </div>
          </div>

          {goals.length === 0 ? (
            <EmptyState
              title="Todavía no tienes objetivos"
              message="Crea tu primer objetivo para empezar a seguir tu evolución."
            />
          ) : filtered.length === 0 ? (
            <EmptyState title="Sin objetivos en este filtro" message="Prueba otro filtro." />
          ) : (
            <div className="space-y-3">
              {filtered.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  progress={progressOf(goal)}
                  onEdit={startEdit}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar objetivo"
        message={`¿Seguro que quieres eliminar el objetivo "${deleteTarget?.name}"? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar objetivo"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Confirmation
        open={confirmDiscard}
        title="Descartar cambios"
        message="Tienes cambios sin guardar. ¿Quieres descartarlos?"
        confirmLabel="Descartar"
        danger
        onConfirm={() => { setConfirmDiscard(false); backToList(); }}
        onCancel={() => setConfirmDiscard(false)}
      />
    </Modal>
  );
}
