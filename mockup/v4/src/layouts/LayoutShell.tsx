import { useEffect, useMemo, useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { Menu, Moon, Sun } from "lucide-react";
import { SidebarContent } from "../components/Sidebar";
import type { NavItem } from "../components/Sidebar";
import { NotificationBell } from "../components/NotificationBell";
import { RouteAsync, ErrorBoundary } from "../components/RouteAsync";
import { ProfileMenu } from "../components/ProfileMenu";
import { ChatbotWidget } from "../components/ChatbotWidget";
import { Confirmation } from "../components/Confirmation";
import { useIncidentState } from "../features/facilities/facilitiesStore";
import { useAuth } from "../features/auth/authContext";
import { getEffectivePermissions, useRoles } from "../features/settings/rolePermissions";
import { useSecuritySettings } from "../features/settings/securitySettings";
import {
  formatNotificationTime,
  markAllNotificationsRead,
  markNotificationRead,
  useCenterNotifications,
  type NotificationCenterRole,
} from "../features/notifications/notificationCenter";
import {
  markAllBroadcastsRead,
  markBroadcastRead,
  useBroadcastsForViewer,
} from "../features/notifications/broadcasts";
import { findNotificationType } from "../features/notifications/notificationTypes";
import {
  markAllRoleInboxRead,
  markRoleInboxItemRead,
  useRoleInbox,
} from "../features/notifications/roleInbox";
import { useClientProfile } from "../features/profile/clientProfile";
import { useTrainerProfile, useUserProfile } from "../features/profile/userProfile";
import { DEMO_TRAINER_EMPLOYEE_ID } from "../features/trainer/trainerProfiles";
import { useTheme } from "../hooks/useTheme";
import { useSwipe } from "../hooks/useSwipe";
import { useIdleTimer } from "../hooks/useIdleTimer";

interface LayoutShellProps {
  navItems: NavItem[];
  userName: string;
  userRole: string;
  initials: string;
  color: string;
  profileTo: string;
  headerExtra?: ReactNode;
}

export function LayoutShell({
  navItems,
  userName,
  userRole,
  initials,
  color,
  profileTo,
  headerExtra,
}: LayoutShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const {
    role,
    logout,
    trainerProfile: activeTrainerProfile,
    trainerEmployeeId,
    clientId,
    receptionEmployeeId,
    maintenanceEmployeeId,
  } = useAuth();
  const clientProfile = useClientProfile(clientId ?? undefined);
  const staffEmployeeId =
    role === "reception"
      ? receptionEmployeeId ?? "emp12"
      : role === "maintenance"
        ? maintenanceEmployeeId ?? "emp13"
        : trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID;
  const trainerProfile = useTrainerProfile(staffEmployeeId);
  const adminProfile = useUserProfile("admin");
  const avatar =
    role === "client"
      ? clientProfile.avatar
      : role === "trainer" || role === "reception" || role === "maintenance"
        ? trainerProfile.avatar
        : role === "admin"
          ? adminProfile.avatar
          : undefined;
  // Se suscribe a los permisos para reaccionar a los cambios de configuración (RF-81).
  const roleConfigs = useRoles();
  const visibleNav = useMemo(() => {
    const permissions = getEffectivePermissions(role, activeTrainerProfile, roleConfigs);
    return navItems.filter((item) => {
      if (item.permission && !permissions.includes(item.permission)) return false;
      if (item.profiles && role === "trainer") {
        return activeTrainerProfile !== null && item.profiles.includes(activeTrainerProfile);
      }
      return true;
    });
  }, [navItems, role, roleConfigs, activeTrainerProfile]);
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const incidents = useIncidentState();
  const security = useSecuritySettings();
  const centerRole: NotificationCenterRole | null =
    role === "admin" || role === "reception" ? role : null;
  const centerNotifications = useCenterNotifications(centerRole);
  const broadcastViewerId =
    role === "client"
      ? clientId ?? "c1"
      : role === "trainer"
        ? trainerEmployeeId ?? DEMO_TRAINER_EMPLOYEE_ID
        : role === "maintenance"
          ? maintenanceEmployeeId ?? "emp13"
          : role === "reception"
            ? receptionEmployeeId ?? "emp12"
            : role === "admin"
              ? "admin"
              : null;
  const broadcasts = useBroadcastsForViewer(
    role,
    broadcastViewerId,
    activeTrainerProfile
  );
  const roleInboxItems = useRoleInbox(role, broadcastViewerId, activeTrainerProfile);
  const notifications = useMemo(() => {
    if (centerRole) {
      const broadcastItems = broadcasts.map((broadcast) => {
        const typeDefinition = findNotificationType(broadcast.type);
        return {
          id: broadcast.id,
          title: broadcast.title,
          description: broadcast.description,
          detail: broadcast.detail,
          type: typeDefinition?.variant ?? "info",
          typeLabel: typeDefinition?.name ?? broadcast.type,
          time: formatNotificationTime(broadcast.createdAt),
          read: broadcast.read,
        };
      });
      return [
        ...broadcastItems,
        ...centerNotifications
          .filter((notification) => !notification.archived)
          .map((notification) => ({
            id: notification.id,
            title: notification.title,
            description: notification.description,
            detail: notification.detail,
            type: notification.type,
            time: formatNotificationTime(notification.createdAt),
            read: notification.read,
          })),
      ];
    }

    return roleInboxItems
      .filter((item) => !item.archived)
      .map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        detail: item.detail,
        type: item.type,
        typeLabel: item.typeLabel,
        time: formatNotificationTime(item.createdAt),
        read: item.read,
      }));
  }, [
    broadcasts,
    centerRole,
    centerNotifications,
    roleInboxItems,
  ]);

  const handleMarkRead = (id: string) => {
    if (centerRole) {
      if (
        broadcasts.some((broadcast) => broadcast.id === id) &&
        role &&
        broadcastViewerId
      ) {
        markBroadcastRead(id, role, broadcastViewerId);
      } else {
        markNotificationRead(id);
      }
      return;
    }
    if (role && broadcastViewerId) {
      markRoleInboxItemRead(id, role, broadcastViewerId);
    }
  };

  const handleMarkAllRead = () => {
    if (centerRole) {
      if (role && broadcastViewerId) {
        markAllBroadcastsRead(role, broadcastViewerId, activeTrainerProfile);
      }
      markAllNotificationsRead(centerRole, incidents);
      return;
    }
    if (role && broadcastViewerId) {
      markAllRoleInboxRead(role, broadcastViewerId, activeTrainerProfile);
    }
  };
  const drawerSwipe = useSwipe(() => setDrawerOpen(false), () => {});

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const [idleWarning, setIdleWarning] = useState(false);
  const resetIdle = useIdleTimer({
    timeoutMs: security.autoLogoutMinutes * 60 * 1000,
    warnMs: 60 * 1000,
    onWarn: () => setIdleWarning(true),
    onTimeout: handleLogout,
    enabled: role !== null && security.autoLogoutMinutes > 0,
  });

  const sidebar = (
    <SidebarContent
      items={visibleNav}
      onNavigate={() => setDrawerOpen(false)}
      onLogout={handleLogout}
      userName={userName}
      userRole={userRole}
      initials={initials}
      color={color}
      avatar={avatar}
    />
  );

  return (
    <div className="min-h-screen bg-stadio-gray-light dark:bg-stadio-black">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-stadio-red focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Saltar al contenido
      </a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-gray-100 dark:border-white/10 bg-white dark:bg-stadio-black lg:block">
        {sidebar}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
            aria-hidden
          />
          <aside
            className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-xl dark:bg-stadio-black"
            {...drawerSwipe}
          >
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-gray-100 pt-[env(safe-area-inset-top)] dark:border-white/10 bg-stadio-gray-light/80 dark:bg-stadio-black/80 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDrawerOpen(true)}
                className="rounded-lg p-2 text-stadio-gray-dark dark:text-white/70 hover:bg-stadio-gray-light dark:hover:bg-white/10 lg:hidden"
                aria-label="Abrir menú"
                aria-expanded={drawerOpen}
              >
                <Menu size={22} />
              </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {headerExtra}
              <button
                onClick={toggleTheme}
                className="rounded-lg p-2 text-stadio-gray-dark dark:text-white/70 hover:bg-stadio-gray-light dark:hover:bg-white/10"
                aria-label="Cambiar tema"
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <NotificationBell
                notifications={notifications}
                onMarkRead={handleMarkRead}
                onMarkAllRead={handleMarkAllRead}
                localReadState={false}
                viewAllTo={
                  centerRole
                    ? "/admin/notifications"
                    : role === "client"
                      ? "/client/notifications"
                      : role === "trainer"
                        ? "/trainer/notifications"
                        : role === "maintenance"
                          ? "/maintenance/notifications"
                          : undefined
                }
              />
              <ProfileMenu
                initials={initials}
                color={color}
                avatar={avatar}
                name={userName}
                role={userRole}
                profileTo={profileTo}
                onLogout={handleLogout}
              />
            </div>
          </div>
        </header>

        <main id="contenido" className="px-4 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pt-8 lg:pb-8 max-w-7xl mx-auto">
          <ErrorBoundary key={location.pathname}>
            <RouteAsync>
              <Outlet />
            </RouteAsync>
          </ErrorBoundary>
        </main>
      </div>

      {role === "client" && <ChatbotWidget />}

      <Confirmation
        open={idleWarning}
        title="Sesión a punto de expirar"
        message="Has estado inactivo un tiempo. Tu sesión se cerrará automáticamente por seguridad."
        confirmLabel="Seguir conectado"
        cancelLabel="Cerrar sesión"
        onConfirm={() => {
          setIdleWarning(false);
          resetIdle();
        }}
        onCancel={handleLogout}
      />
    </div>
  );
}
