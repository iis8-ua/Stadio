import { AlertTriangle, Bell, User, Wrench } from "lucide-react";
import { LayoutShell } from "./LayoutShell";
import type { NavItem } from "../components/Sidebar";
import { useAuth } from "../features/auth/authContext";
import { findEmployeeById } from "../data/employees";

const navItems: NavItem[] = [
  { to: "/maintenance/incidents", label: "Incidencias", icon: AlertTriangle },
  { to: "/maintenance/notifications", label: "Notificaciones", icon: Bell },
  { to: "/maintenance/equipment", label: "Equipos", icon: Wrench },
  { to: "/maintenance/profile", label: "Perfil", icon: User },
];

export function MaintenanceLayout() {
  const { maintenanceEmployeeId } = useAuth();
  const employee = findEmployeeById(maintenanceEmployeeId ?? "emp13");

  return (
    <LayoutShell
      navItems={navItems}
      userName={employee?.name ?? "Mantenimiento"}
      userRole="Mantenimiento"
      initials={employee?.initials ?? "MT"}
      color={employee?.color ?? "#475569"}
      profileTo="/maintenance/profile"
    />
  );
}
