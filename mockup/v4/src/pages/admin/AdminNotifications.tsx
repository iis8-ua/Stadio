import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tags,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { Card, CardBody, CardHeader } from "../../components/Card";
import { Confirmation } from "../../components/Confirmation";
import { EmptyState } from "../../components/EmptyState";
import { Field, Input, Select, Textarea } from "../../components/Input";
import { Modal } from "../../components/Modal";
import { Pagination } from "../../components/Pagination";
import { StatCard } from "../../components/StatCard";
import { useAuth } from "../../features/auth/authContext";
import { useIncidentState } from "../../features/facilities/facilitiesStore";
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CATEGORY_LABELS,
  NOTIFICATION_TYPE_LABELS,
  archiveNotification,
  formatNotificationTime,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationUnread,
  removeNotification,
  restoreNotification,
  useCenterNotifications,
  type CenterNotificationView,
  type NotificationCenterRole,
  type NotificationCenterType,
  type NotificationCategory,
} from "../../features/notifications/notificationCenter";
import {
  BROADCAST_ROLES,
  BROADCAST_ROLE_LABELS,
  addBroadcast,
  countBroadcastReads,
  deleteBroadcast,
  useBroadcastState,
  type BroadcastAudienceRole,
  type BroadcastNotification,
} from "../../features/notifications/broadcasts";
import {
  createNotificationType,
  deleteNotificationType,
  findNotificationType,
  getNotificationTypes,
  updateNotificationType,
  useNotificationTypes,
  type NotificationTypeDefinition,
} from "../../features/notifications/notificationTypes";
import {
  TRAINER_PROFILE_LABELS,
  TRAINER_PROFILE_ORDER,
} from "../../features/trainer/trainerProfiles";
import { useToast } from "../../hooks/useToast";
import type { TrainerProfile } from "../../types";

const PAGE_SIZE = 6;

type AdminNotificationTab = "inbox" | "sent";

type StatusFilter = "all" | "unread" | "read" | "archived";
type PeriodFilter = "all" | "today" | "week" | "month";

const TYPE_META: Record<
  NotificationCenterType,
  {
    label: string;
    variant: "info" | "warning" | "success" | "error";
    icon: typeof Info;
    iconClass: string;
  }
> = {
  info: {
    label: NOTIFICATION_TYPE_LABELS.info,
    variant: "info",
    icon: Info,
    iconClass: "bg-stadio-blue-bg text-stadio-blue dark:bg-blue-950/50 dark:text-blue-300",
  },
  warning: {
    label: NOTIFICATION_TYPE_LABELS.warning,
    variant: "warning",
    icon: AlertTriangle,
    iconClass:
      "bg-stadio-amber-bg text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
  },
  success: {
    label: NOTIFICATION_TYPE_LABELS.success,
    variant: "success",
    icon: CheckCircle2,
    iconClass:
      "bg-stadio-green-bg text-stadio-green dark:bg-green-950/50 dark:text-green-300",
  },
  error: {
    label: NOTIFICATION_TYPE_LABELS.error,
    variant: "error",
    icon: XCircle,
    iconClass: "bg-red-100 text-stadio-red dark:bg-red-950/50 dark:text-red-300",
  },
};

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "unread", label: "Sin leer" },
  { value: "read", label: "Leídas" },
  { value: "archived", label: "Archivadas" },
];

const PERIOD_OPTIONS: { value: PeriodFilter; label: string }[] = [
  { value: "all", label: "Cualquier fecha" },
  { value: "today", label: "Hoy" },
  { value: "week", label: "Últimos 7 días" },
  { value: "month", label: "Últimos 30 días" },
];

function inPeriod(createdAt: string, period: PeriodFilter, now: Date): boolean {
  if (period === "all") return true;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return false;
  if (period === "today") {
    return date.toDateString() === now.toDateString();
  }
  const diff = now.getTime() - date.getTime();
  if (diff < 0) return false;
  if (period === "week") return diff <= 7 * 86_400_000;
  return diff <= 30 * 86_400_000;
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function AdminNotifications() {
  const { notify } = useToast();
  const { role } = useAuth();
  const centerRole: NotificationCenterRole = role === "reception" ? "reception" : "admin";
  const incidents = useIncidentState();
  const notifications = useCenterNotifications(centerRole);
  const broadcastState = useBroadcastState();
  const sentBroadcasts = broadcastState.broadcasts;
  const notificationTypes = useNotificationTypes();

  const [tab, setTab] = useState<AdminNotificationTab>("inbox");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | NotificationCenterType>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | NotificationCategory>("all");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CenterNotificationView | null>(null);
  const [broadcastDeleteTarget, setBroadcastDeleteTarget] =
    useState<BroadcastNotification | null>(null);
  const [now] = useState(() => new Date());

  const [composeOpen, setComposeOpen] = useState(false);
  const [formTitle, setFormTitle] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [formType, setFormType] = useState("info");
  const [formRoles, setFormRoles] = useState<BroadcastAudienceRole[]>(["client"]);
  const [formTrainerProfiles, setFormTrainerProfiles] = useState<TrainerProfile[]>([]);
  const [formError, setFormError] = useState("");

  const [typesOpen, setTypesOpen] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [newTypeVariant, setNewTypeVariant] = useState<NotificationCenterType>("info");
  const [typeError, setTypeError] = useState("");
  const [editingTypeId, setEditingTypeId] = useState<string | null>(null);
  const [editingTypeName, setEditingTypeName] = useState("");
  const [editingTypeVariant, setEditingTypeVariant] =
    useState<NotificationCenterType>("info");
  const [deleteTypeTarget, setDeleteTypeTarget] =
    useState<NotificationTypeDefinition | null>(null);

  const activeNotifications = notifications.filter((item) => !item.archived);
  const unreadCount = activeNotifications.filter((item) => !item.read).length;
  const archivedCount = notifications.filter((item) => item.archived).length;
  const incidentCount = activeNotifications.filter((item) => item.category === "incidents").length;

  const filtered = useMemo(() => {
    const needle = normalizeText(query.trim());
    return notifications.filter((item) => {
      if (statusFilter === "archived") {
        if (!item.archived) return false;
      } else if (item.archived) {
        return false;
      }
      if (statusFilter === "unread" && item.read) return false;
      if (statusFilter === "read" && !item.read) return false;
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!inPeriod(item.createdAt, periodFilter, now)) return false;
      if (needle) {
        const haystack = normalizeText(`${item.title} ${item.description} ${item.detail}`);
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [notifications, query, typeFilter, statusFilter, categoryFilter, periodFilter, now]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hasFilters =
    query.trim() !== "" ||
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    periodFilter !== "all";

  const selected = selectedId
    ? notifications.find((item) => item.id === selectedId) ?? null
    : null;

  const resetFilters = () => {
    setQuery("");
    setTypeFilter("all");
    setStatusFilter("all");
    setCategoryFilter("all");
    setPeriodFilter("all");
    setPage(1);
  };

  const openDetail = (item: CenterNotificationView) => {
    setSelectedId(item.id);
    if (!item.read) markNotificationRead(item.id);
  };

  const toggleRead = (item: CenterNotificationView) => {
    if (item.read) {
      markNotificationUnread(item.id);
      notify("Notificación marcada como no leída", "info");
    } else {
      markNotificationRead(item.id);
      notify("Notificación marcada como leída", "success");
    }
  };

  const toggleArchive = (item: CenterNotificationView) => {
    if (item.archived) {
      restoreNotification(item.id);
      notify("Notificación restaurada en la bandeja", "success");
    } else {
      archiveNotification(item.id);
      notify("Notificación archivada", "success");
    }
  };

  const allRolesSelected = formRoles.length === BROADCAST_ROLES.length;

  const openCompose = () => {
    setFormTitle("");
    setFormMessage("");
    setFormType(notificationTypes[0]?.id ?? "info");
    setFormRoles(["client"]);
    setFormTrainerProfiles([]);
    setFormError("");
    setComposeOpen(true);
  };

  const toggleFormRole = (roleOption: BroadcastAudienceRole) => {
    setFormError("");
    setFormRoles((current) =>
      current.includes(roleOption)
        ? current.filter((item) => item !== roleOption)
        : [...current, roleOption]
    );
  };

  const toggleAllRoles = () => {
    setFormError("");
    setFormRoles(allRolesSelected ? [] : BROADCAST_ROLES.map((item) => item.id));
  };

  const toggleFormTrainerProfile = (profile: TrainerProfile) => {
    setFormError("");
    setFormTrainerProfiles((current) =>
      current.includes(profile)
        ? current.filter((item) => item !== profile)
        : [...current, profile]
    );
  };

  const openTypeManager = () => {
    setTypesOpen(true);
    setNewTypeName("");
    setNewTypeVariant("info");
    setTypeError("");
    setEditingTypeId(null);
    setEditingTypeName("");
    setEditingTypeVariant("info");
  };

  const closeTypeManager = () => {
    setTypesOpen(false);
    setNewTypeName("");
    setNewTypeVariant("info");
    setTypeError("");
    setEditingTypeId(null);
    setEditingTypeName("");
    setEditingTypeVariant("info");
  };

  const createType = () => {
    const result = createNotificationType(newTypeName, newTypeVariant);
    if (!result.ok) {
      setTypeError(result.error);
      return;
    }
    setNewTypeName("");
    setNewTypeVariant("info");
    setTypeError("");
    setFormType(result.type.id);
    notify(`Tipo "${result.type.name}" creado`, "success");
  };

  const startEditType = (type: NotificationTypeDefinition) => {
    setEditingTypeId(type.id);
    setEditingTypeName(type.name);
    setEditingTypeVariant(type.variant);
    setTypeError("");
  };

  const saveTypeEdit = () => {
    if (!editingTypeId) return;
    const result = updateNotificationType(
      editingTypeId,
      editingTypeName,
      editingTypeVariant
    );
    if (!result.ok) {
      setTypeError(result.error);
      return;
    }
    setEditingTypeId(null);
    setEditingTypeName("");
    setEditingTypeVariant("info");
    setTypeError("");
    notify("Tipo de notificación actualizado", "success");
  };

  const requestDeleteType = (type: NotificationTypeDefinition) => {
    const usage = sentBroadcasts.filter((broadcast) => broadcast.type === type.id).length;
    if (usage > 0) {
      setTypeError(
        `No se puede eliminar "${type.name}": hay ${usage} ${
          usage === 1 ? "notificación asociada" : "notificaciones asociadas"
        }.`
      );
      return;
    }
    setTypeError("");
    setDeleteTypeTarget(type);
  };

  const confirmDeleteType = () => {
    if (!deleteTypeTarget) return;
    const result = deleteNotificationType(deleteTypeTarget.id);
    if (!result.ok) {
      setTypeError(result.error);
      setDeleteTypeTarget(null);
      return;
    }
    if (formType === deleteTypeTarget.id) {
      const fallback = getNotificationTypes().find((type) => type.id !== deleteTypeTarget.id);
      setFormType(fallback?.id ?? "info");
    }
    notify("Tipo de notificación eliminado", "info");
    setDeleteTypeTarget(null);
  };

  const formatTrainerProfiles = (profiles: TrainerProfile[]): string =>
    profiles.map((profile) => TRAINER_PROFILE_LABELS[profile]).join(", ");

  const submitBroadcast = () => {
    const title = formTitle.trim();
    const message = formMessage.trim();
    if (!title || !message) {
      setFormError("Completa el título y el mensaje de la notificación.");
      return;
    }
    if (!findNotificationType(formType)) {
      setFormError("Selecciona un tipo de notificación válido.");
      return;
    }
    if (formRoles.length === 0) {
      setFormError("Selecciona al menos un destinatario.");
      return;
    }
    const trainerProfiles = formRoles.includes("trainer") && formTrainerProfiles.length > 0
      ? formTrainerProfiles
      : undefined;
    addBroadcast({
      title,
      description: message,
      detail: message,
      type: formType,
      audienceRoles: formRoles,
      ...(trainerProfiles ? { trainerProfiles } : {}),
      createdBy: centerRole === "reception" ? "Recepción" : "Administración",
    });
    setComposeOpen(false);
    setTab("sent");
    notify(
      formRoles.length === BROADCAST_ROLES.length
        ? "Notificación enviada a todos los roles"
        : `Notificación enviada a ${formRoles.length} ${
            formRoles.length === 1 ? "rol" : "roles"
          }`,
      "success"
    );
  };

  const confirmDeleteBroadcast = () => {
    if (!broadcastDeleteTarget) return;
    deleteBroadcast(broadcastDeleteTarget.id);
    setBroadcastDeleteTarget(null);
    notify("Notificación enviada eliminada", "success");
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    removeNotification(deleteTarget.id);
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
    notify("Notificación eliminada", "success");
  };

  const markAllRead = () => {
    markAllNotificationsRead(centerRole, incidents);
    notify("Todas las notificaciones marcadas como leídas", "success");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-stadio-black dark:text-white">
                Notificaciones
              </h1>
              <p className="mt-0.5 text-sm text-stadio-gray dark:text-white/50">
                Crea comunicados para clientes, entrenadores, mantenimiento y otros roles, y
                gestiona la bandeja de {centerRole === "reception" ? "recepción" : "administración"}.
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={openTypeManager}>
            <Tags size={16} /> TIPOS
          </Button>
          <Button onClick={openCompose}>
            <Plus size={16} /> NUEVA NOTIFICACIÓN
          </Button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Secciones de notificaciones"
        className="flex gap-1 overflow-x-auto rounded-xl border border-gray-200 bg-white p-1 dark:border-white/10 dark:bg-stadio-black"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "inbox"}
          onClick={() => setTab("inbox")}
          className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
            tab === "inbox"
              ? "bg-stadio-red text-white"
              : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
          }`}
        >
          Bandeja ({activeNotifications.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "sent"}
          onClick={() => setTab("sent")}
          className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
            tab === "sent"
              ? "bg-stadio-red text-white"
              : "text-stadio-gray-dark hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
          }`}
        >
          Enviadas ({sentBroadcasts.length})
        </button>
      </div>

      {tab === "inbox" && (
        <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="En bandeja"
          value={String(activeNotifications.length)}
          icon={<Bell size={20} />}
        />
        <StatCard
          label="Sin leer"
          value={String(unreadCount)}
          icon={<Circle size={20} />}
        />
        <StatCard
          label="Incidencias"
          value={String(incidentCount)}
          icon={<AlertTriangle size={20} />}
        />
        <StatCard
          label="Archivadas"
          value={String(archivedCount)}
          icon={<Archive size={20} />}
        />
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-stadio-gray"
              />
              <Input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Buscar notificaciones..."
                aria-label="Buscar notificaciones"
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as StatusFilter);
                setPage(1);
              }}
              aria-label="Filtrar por estado"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value as "all" | NotificationCategory);
                setPage(1);
              }}
              aria-label="Filtrar por categoría"
            >
              <option value="all">Todas las categorías</option>
              {NOTIFICATION_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {NOTIFICATION_CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
            <Select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as "all" | NotificationCenterType);
                setPage(1);
              }}
              aria-label="Filtrar por tipo"
            >
              <option value="all">Todos los tipos</option>
              {(Object.keys(TYPE_META) as NotificationCenterType[]).map((type) => (
                <option key={type} value={type}>
                  {TYPE_META[type].label}
                </option>
              ))}
            </Select>
            <Select
              value={periodFilter}
              onChange={(event) => {
                setPeriodFilter(event.target.value as PeriodFilter);
                setPage(1);
              }}
              aria-label="Filtrar por fecha"
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <p className="text-xs text-stadio-gray dark:text-white/40">
              {filtered.length} {filtered.length === 1 ? "notificación" : "notificaciones"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-stadio-gray-dark hover:text-stadio-red dark:text-white/50"
                >
                  <RotateCcw size={13} /> Limpiar filtros
                </button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={markAllRead}
                disabled={unreadCount === 0}
              >
                <CheckCheck size={14} /> MARCAR TODAS COMO LEÍDAS
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="p-0">
          {paged.length === 0 ? (
            <EmptyState
              title={
                statusFilter === "archived"
                  ? "No hay notificaciones archivadas"
                  : "No hay notificaciones"
              }
              message={
                hasFilters
                  ? "Prueba a cambiar o limpiar los filtros."
                  : "Cuando haya avisos para administración o recepción aparecerán aquí."
              }
            />
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-white/10">
              {paged.map((item) => {
                const meta = TYPE_META[item.type];
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openDetail(item)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openDetail(item);
                      }
                    }}
                    className={`flex cursor-pointer flex-col gap-3 px-4 py-4 transition-colors hover:bg-stadio-gray-light/50 dark:hover:bg-white/5 sm:flex-row sm:items-start ${
                      !item.read && !item.archived
                        ? "bg-stadio-red/[0.025] dark:bg-white/[0.02]"
                        : ""
                    }`}
                  >
                    <span
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.iconClass}`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.read && !item.archived && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-stadio-red"
                            aria-label="Sin leer"
                          />
                        )}
                        <p className="text-sm font-bold text-stadio-black dark:text-white">
                          {item.title}
                        </p>
                        {item.archived && <Badge variant="neutral">Archivada</Badge>}
                        <Badge variant="neutral">
                          {NOTIFICATION_CATEGORY_LABELS[item.category]}
                        </Badge>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-stadio-gray-dark dark:text-white/60">
                        {item.description}
                      </p>
                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-stadio-gray dark:text-white/40">
                        <Clock size={12} /> {formatNotificationTime(item.createdAt, now)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1 self-end sm:self-start">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleRead(item);
                        }}
                        className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                        aria-label={
                          item.read ? "Marcar como no leída" : "Marcar como leída"
                        }
                        title={item.read ? "Marcar como no leída" : "Marcar como leída"}
                      >
                        {item.read ? <Circle size={16} /> : <Check size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleArchive(item);
                        }}
                        className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-stadio-gray-light dark:text-white/60 dark:hover:bg-white/10"
                        aria-label={item.archived ? "Restaurar" : "Archivar"}
                        title={item.archived ? "Restaurar" : "Archivar"}
                      >
                        {item.archived ? <RotateCcw size={16} /> : <Archive size={16} />}
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setDeleteTarget(item);
                        }}
                        className="rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-red-50 hover:text-stadio-red dark:text-white/60 dark:hover:bg-red-950/30"
                        aria-label="Eliminar"
                        title="Eliminar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      <Pagination
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
      />
        </>
      )}

      {tab === "sent" && (
        <Card>
          <CardHeader
            title="NOTIFICACIONES ENVIADAS"
            subtitle={`${sentBroadcasts.length} ${
              sentBroadcasts.length === 1 ? "notificación creada" : "notificaciones creadas"
            }`}
          />
          <CardBody className="p-0">
            {sentBroadcasts.length === 0 ? (
              <EmptyState
                title="Todavía no has enviado notificaciones"
                message="Pulsa «Nueva notificación» para crear un aviso para clientes, entrenadores, mantenimiento o todos."
              />
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-white/10">
                {sentBroadcasts.map((broadcast) => {
                  const typeDefinition = findNotificationType(broadcast.type);
                  const meta = TYPE_META[typeDefinition?.variant ?? "info"];
                  const Icon = meta.icon;
                  const reads = countBroadcastReads(broadcast.id, broadcastState);
                  const allRolesAudience =
                    broadcast.audienceRoles.length === BROADCAST_ROLES.length &&
                    (!broadcast.trainerProfiles ||
                      broadcast.trainerProfiles.length === 0);
                  return (
                    <div
                      key={broadcast.id}
                      className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start"
                    >
                      <span
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.iconClass}`}
                      >
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-stadio-black dark:text-white">
                            {broadcast.title}
                          </p>
                          <Badge variant={meta.variant}>
                            {typeDefinition?.name ?? broadcast.type}
                          </Badge>
                        </div>
                        <p className="mt-1 whitespace-pre-line text-xs text-stadio-gray-dark dark:text-white/60">
                          {broadcast.description}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {allRolesAudience ? (
                            <Badge variant="info">Todos los roles</Badge>
                          ) : (
                            broadcast.audienceRoles.map((audienceRole) => (
                              <Badge key={audienceRole} variant="neutral">
                                {BROADCAST_ROLE_LABELS[audienceRole]}
                                {audienceRole === "trainer" &&
                                broadcast.trainerProfiles &&
                                broadcast.trainerProfiles.length > 0
                                  ? `: ${formatTrainerProfiles(
                                      broadcast.trainerProfiles
                                    )}`
                                  : ""}
                              </Badge>
                            ))
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-stadio-gray dark:text-white/40">
                            <Clock size={12} /> {broadcast.createdBy} ·{" "}
                            {formatNotificationTime(broadcast.createdAt, now)}
                          </span>
                          <span className="text-[11px] text-stadio-gray dark:text-white/40">
                            {reads} {reads === 1 ? "lectura" : "lecturas"}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBroadcastDeleteTarget(broadcast)}
                        className="self-end rounded-lg p-2 text-stadio-gray-dark transition-colors hover:bg-red-50 hover:text-stadio-red dark:text-white/60 dark:hover:bg-red-950/30 sm:self-start"
                        aria-label="Eliminar notificación enviada"
                        title="Eliminar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      )}

      <Modal
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title="Detalle de la notificación"
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={TYPE_META[selected.type].variant}>
                {TYPE_META[selected.type].label}
              </Badge>
              <Badge variant="neutral">
                {NOTIFICATION_CATEGORY_LABELS[selected.category]}
              </Badge>
              {selected.archived && <Badge variant="neutral">Archivada</Badge>}
              <span className="inline-flex items-center gap-1 text-xs text-stadio-gray dark:text-white/50">
                <Clock size={13} />{" "}
                {formatNotificationTime(selected.createdAt, now)}
              </span>
            </div>

            <div className="rounded-xl bg-stadio-gray-light/70 p-4 dark:bg-white/5">
              <h3 className="text-base font-extrabold text-stadio-black dark:text-white">
                {selected.title}
              </h3>
              <p className="mt-1 text-sm text-stadio-gray-dark dark:text-white/70">
                {selected.description}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-stadio-gray-dark dark:text-white/70">
              {selected.detail}
            </p>

            {selected.link && (
              <Link
                to={selected.link}
                onClick={() => setSelectedId(null)}
                className="inline-flex"
              >
                <Button variant="secondary" size="sm">
                  Ir a {NOTIFICATION_CATEGORY_LABELS[selected.category]}{" "}
                  <ChevronRight size={15} />
                </Button>
              </Link>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 dark:border-white/10">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleRead(selected)}
                >
                  {selected.read ? (
                    <>
                      <Circle size={14} /> MARCAR COMO NO LEÍDA
                    </>
                  ) : (
                    <>
                      <Check size={14} /> MARCAR COMO LEÍDA
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => toggleArchive(selected)}
                >
                  {selected.archived ? (
                    <>
                      <RotateCcw size={14} /> RESTAURAR
                    </>
                  ) : (
                    <>
                      <Archive size={14} /> ARCHIVAR
                    </>
                  )}
                </Button>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash2 size={14} /> ELIMINAR
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Confirmation
        open={deleteTarget !== null}
        title="Eliminar notificación"
        message={`¿Eliminar "${deleteTarget?.title ?? ""}" de la bandeja? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Nueva notificación"
        size="lg"
      >
        <div className="space-y-4">
          <Field label="Título">
            <Input
              value={formTitle}
              onChange={(event) => {
                setFormTitle(event.target.value);
                setFormError("");
              }}
              placeholder="Ej. Cierre de pista por mantenimiento"
            />
          </Field>

          <Field label="Mensaje">
            <Textarea
              rows={4}
              value={formMessage}
              onChange={(event) => {
                setFormMessage(event.target.value);
                setFormError("");
              }}
              placeholder="Escribe el contenido que recibirán los destinatarios."
            />
          </Field>

          <Field label="Tipo de notificación">
            <Select
              value={formType}
              onChange={(event) => {
                setFormType(event.target.value);
                setFormError("");
              }}
            >
              {notificationTypes.map((typeDefinition) => (
                <option key={typeDefinition.id} value={typeDefinition.id}>
                  {typeDefinition.name}
                </option>
              ))}
            </Select>
          </Field>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
              Destinatarios
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-gray-100 p-3 transition-colors hover:border-stadio-red/40 dark:border-white/10">
                <input
                  type="checkbox"
                  checked={allRolesSelected}
                  onChange={toggleAllRoles}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-stadio-black dark:text-white">
                    Todos
                  </span>
                  <span className="block text-[11px] text-stadio-gray dark:text-white/50">
                    Clientes, entrenadores, mantenimiento, administración y recepción.
                  </span>
                </span>
              </label>
              {BROADCAST_ROLES.map((audienceRole) => {
                const checked = formRoles.includes(audienceRole.id);
                return (
                  <label
                    key={audienceRole.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 transition-colors ${
                      checked
                        ? "border-stadio-red bg-stadio-red/5 dark:border-stadio-red/60 dark:bg-stadio-red/10"
                        : "border-gray-100 hover:border-stadio-red/40 dark:border-white/10"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFormRole(audienceRole.id)}
                      className="h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
                    />
                    <span className="text-sm font-semibold text-stadio-black dark:text-white">
                      {audienceRole.label}
                    </span>
                  </label>
                );
              })}
            </div>
            {formRoles.includes("trainer") && (
              <div className="mt-3 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                <p className="text-xs font-semibold text-stadio-gray-dark dark:text-white/60">
                  Tipo de entrenador
                </p>
                <p className="mt-0.5 text-[11px] text-stadio-gray dark:text-white/50">
                  Si no marcas ninguno se enviará a todos los entrenadores.
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {TRAINER_PROFILE_ORDER.map((profile) => {
                    const checked = formTrainerProfiles.includes(profile);
                    return (
                      <label
                        key={profile}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors ${
                          checked
                            ? "border-stadio-red bg-stadio-red/5 dark:border-stadio-red/60 dark:bg-stadio-red/10"
                            : "border-gray-100 hover:border-stadio-red/40 dark:border-white/10"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFormTrainerProfile(profile)}
                          className="h-4 w-4 rounded border-gray-300 text-stadio-red focus:ring-red-500"
                        />
                        <span className="text-xs font-semibold text-stadio-black dark:text-white">
                          {TRAINER_PROFILE_LABELS[profile]}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/50">
                  Se enviará a:{" "}
                  <span className="font-semibold text-stadio-gray-dark dark:text-white/70">
                    {formTrainerProfiles.length === 0
                      ? "todos los entrenadores"
                      : formatTrainerProfiles(formTrainerProfiles)}
                  </span>
                  .
                </p>
              </div>
            )}
            <p className="mt-2 text-[11px] text-stadio-gray dark:text-white/50">
              Se enviará a:{" "}
              <span className="font-semibold text-stadio-gray-dark dark:text-white/70">
                {formRoles.length === 0
                  ? "ningún destinatario seleccionado"
                  : formRoles
                      .map((selectedRole) =>
                        selectedRole === "trainer" &&
                        formTrainerProfiles.length > 0
                          ? `Entrenadores (${formatTrainerProfiles(formTrainerProfiles)})`
                          : BROADCAST_ROLE_LABELS[selectedRole]
                      )
                      .join(", ")}
              </span>
              .
            </p>
          </div>

          {formError && (
            <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-2.5 text-xs text-stadio-red dark:border-red-900/40 dark:bg-red-950/20">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <Button variant="ghost" onClick={() => setComposeOpen(false)}>
              CANCELAR
            </Button>
            <Button onClick={submitBroadcast}>
              ENVIAR
            </Button>
          </div>
        </div>
      </Modal>

      <Confirmation
        open={broadcastDeleteTarget !== null}
        title="Eliminar notificación enviada"
        message={`¿Eliminar "${broadcastDeleteTarget?.title ?? ""}"? Dejará de mostrarse a todos los destinatarios.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDeleteBroadcast}
        onCancel={() => setBroadcastDeleteTarget(null)}
      />

      <Modal
        open={typesOpen}
        onClose={closeTypeManager}
        title="Tipos de notificación"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-sm text-stadio-gray dark:text-white/60">
            Puedes añadir, renombrar, cambiar el estilo visual o eliminar tipos que no tengan
            notificaciones asociadas. Al renombrar un tipo, también se actualiza en las
            notificaciones que lo usan.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              value={newTypeName}
              onChange={(event) => {
                setNewTypeName(event.target.value);
                setTypeError("");
              }}
              placeholder="Nuevo tipo de notificación"
              aria-label="Nombre del nuevo tipo de notificación"
              className="min-w-0 flex-1"
            />
            <Select
              value={newTypeVariant}
              onChange={(event) =>
                setNewTypeVariant(event.target.value as NotificationCenterType)
              }
              aria-label="Estilo visual del nuevo tipo"
              className="w-full shrink-0 sm:w-40"
            >
              {(Object.keys(TYPE_META) as NotificationCenterType[]).map((variant) => (
                <option key={variant} value={variant}>
                  {TYPE_META[variant].label}
                </option>
              ))}
            </Select>
            <Button className="shrink-0" onClick={createType}>
              CREAR
            </Button>
          </div>

          {typeError && (
            <p className="rounded-lg bg-red-50 p-2 text-xs font-semibold text-stadio-red dark:bg-red-950/30">
              {typeError}
            </p>
          )}

          <div className="space-y-2">
            {notificationTypes.map((item) => {
              const usage = sentBroadcasts.filter(
                (broadcast) => broadcast.type === item.id
              ).length;
              const editing = editingTypeId === item.id;
              const variantMeta = TYPE_META[item.variant];
              const VariantIcon = variantMeta.icon;
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-xl border border-gray-100 p-2.5 dark:border-white/10 sm:flex-row sm:items-center"
                >
                  {editing ? (
                    <>
                      <Input
                        value={editingTypeName}
                        onChange={(event) => setEditingTypeName(event.target.value)}
                        aria-label={`Nuevo nombre para ${item.name}`}
                        className="min-w-0 flex-1"
                      />
                      <div className="flex shrink-0 items-center gap-2">
                        <Select
                          value={editingTypeVariant}
                          onChange={(event) =>
                            setEditingTypeVariant(
                              event.target.value as NotificationCenterType
                            )
                          }
                          aria-label={`Estilo visual para ${item.name}`}
                          className="min-w-0 flex-1 sm:w-40 sm:flex-none"
                        >
                          {(Object.keys(TYPE_META) as NotificationCenterType[]).map(
                            (variant) => (
                              <option key={variant} value={variant}>
                                {TYPE_META[variant].label}
                              </option>
                            )
                          )}
                        </Select>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={saveTypeEdit}
                          aria-label="Guardar tipo"
                        >
                          <Check size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingTypeId(null);
                            setEditingTypeName("");
                            setEditingTypeVariant("info");
                            setTypeError("");
                          }}
                          aria-label="Cancelar edición"
                        >
                          <X size={14} />
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${variantMeta.iconClass}`}
                        >
                          <VariantIcon size={15} />
                        </span>
                        <span
                          className="min-w-0 break-words text-sm font-semibold text-stadio-black dark:text-white"
                          title={item.name}
                        >
                          {item.name}
                        </span>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                        <Badge variant={variantMeta.variant}>
                          {variantMeta.label}
                        </Badge>
                        <Badge variant="neutral">
                          {usage} {usage === 1 ? "notificación" : "notificaciones"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => startEditType(item)}
                          aria-label={`Editar ${item.name}`}
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => requestDeleteType(item)}
                          aria-label={`Eliminar ${item.name}`}
                          title={
                            usage > 0
                              ? "No se puede eliminar un tipo con notificaciones asociadas"
                              : "Eliminar tipo"
                          }
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Modal>

      <Confirmation
        open={deleteTypeTarget !== null}
        title="Eliminar tipo de notificación"
        message={`¿Seguro que quieres eliminar "${deleteTypeTarget?.name ?? ""}"? Solo es posible si no tiene notificaciones asociadas.`}
        confirmLabel="Eliminar"
        danger
        onConfirm={confirmDeleteType}
        onCancel={() => setDeleteTypeTarget(null)}
      />
    </div>
  );
}
