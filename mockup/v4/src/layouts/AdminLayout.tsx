import {
  Bell,
  LayoutDashboard,
  Users,
  UserCog,
  CalendarDays,
  Ticket,
  Trophy,
  Award,
  Building2,
  Megaphone,
  Settings,
  User,
} from "lucide-react";
import { LayoutShell } from "./LayoutShell";
import type { NavItem } from "../components/Sidebar";
import { useAuth } from "../features/auth/authContext";
import { findEmployeeById } from "../data/employees";

const navItems: NavItem[] = [
  { to: "/admin/dashboard", label: "Inicio", icon: LayoutDashboard },
  { to: "/admin/notifications", label: "Notificaciones", icon: Bell, permission: "notificaciones.ver" },
  { to: "/admin/clients", label: "Clientes", icon: Users, permission: "clientes.ver" },
  { to: "/admin/employees", label: "Empleados", icon: UserCog, permission: "empleados.gestionar" },
  { to: "/admin/classes", label: "Clases", icon: CalendarDays, permission: "clases.gestionar" },
  { to: "/admin/bookings", label: "Reservas", icon: Ticket, permission: "reservas.gestionar" },
  { to: "/admin/sports", label: "Deportes", icon: Trophy, permission: "deportes.ver_reservas" },
  { to: "/admin/community", label: "Comunidad", icon: Award },
  { to: "/admin/facilities", label: "Instalaciones", icon: Building2, permission: "instalaciones.ver" },
  { to: "/admin/promotions", label: "Promociones", icon: Megaphone, permission: "promociones.ver" },
  { to: "/admin/settings", label: "Configuración", icon: Settings, permission: "config.editar" },
  { to: "/admin/profile", label: "Perfil", icon: User },
];

export function AdminLayout() {
  const { role, receptionEmployeeId } = useAuth();
  const receptionEmployee =
    role === "reception"
      ? findEmployeeById(receptionEmployeeId ?? "emp12")
      : undefined;
  const isReception = role === "reception";

  return (
    <LayoutShell
      navItems={navItems}
      userName={isReception ? receptionEmployee?.name ?? "Recepción" : "Laura"}
      userRole={isReception ? "Recepción" : "Administración"}
      initials={isReception ? receptionEmployee?.initials ?? "RE" : "LA"}
      color={isReception ? receptionEmployee?.color ?? "#0d9488" : "#111111"}
      profileTo="/admin/profile"
    />
  );
}
