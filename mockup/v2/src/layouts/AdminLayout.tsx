import {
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

const navItems = [
  { to: "/admin/dashboard", label: "Inicio", icon: LayoutDashboard },
  { to: "/admin/clients", label: "Clientes", icon: Users, permission: "clientes.ver" },
  { to: "/admin/employees", label: "Empleados", icon: UserCog, permission: "empleados.gestionar" },
  { to: "/admin/classes", label: "Clases", icon: CalendarDays, permission: "clases.gestionar" },
  { to: "/admin/bookings", label: "Reservas", icon: Ticket, permission: "reservas.gestionar" },
  { to: "/admin/sports", label: "Deportes", icon: Trophy, permission: "deportes.ver_reservas" },
  { to: "/admin/community", label: "Comunidad", icon: Award },
  { to: "/admin/facilities", label: "Instalaciones", icon: Building2 },
  { to: "/admin/promotions", label: "Promociones", icon: Megaphone },
  { to: "/admin/settings", label: "Configuración", icon: Settings, permission: "config.editar" },
  { to: "/admin/profile", label: "Perfil", icon: User },
];

export function AdminLayout() {
  return (
    <LayoutShell
      navItems={navItems}
      title="STADIO"
      subtitle="Admin Portal"
      userName="Laura"
      userRole="Administración"
      initials="LA"
      color="#111111"
      profileTo="/admin/profile"
    />
  );
}
