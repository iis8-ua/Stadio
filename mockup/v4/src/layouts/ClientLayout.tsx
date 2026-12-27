import { Bell, LayoutDashboard, Dumbbell, BookOpen, CalendarDays, CalendarClock, Megaphone, TrendingUp, Trophy, User, Users } from "lucide-react";
import { LayoutShell } from "./LayoutShell";
import { useCurrentClient } from "../features/auth/useCurrentClient";

const navItems = [
  { to: "/client/dashboard", label: "Inicio", icon: LayoutDashboard },
  { to: "/client/notifications", label: "Notificaciones", icon: Bell },
  { to: "/client/training", label: "Entrenamiento", icon: Dumbbell },
  { to: "/client/exercises", label: "Biblioteca", icon: BookOpen },
  { to: "/client/progress", label: "Progreso", icon: TrendingUp },
  { to: "/client/community", label: "Comunidad", icon: Users },
  { to: "/client/promotions", label: "Promociones", icon: Megaphone },
  { to: "/client/bookings", label: "Clases", icon: CalendarDays, permission: "reservas.reservar" },
  { to: "/client/reservations", label: "Reservas", icon: CalendarClock },
  { to: "/client/sports", label: "Deportes", icon: Trophy },
  { to: "/client/profile", label: "Perfil", icon: User },
];

export function ClientLayout() {
  const client = useCurrentClient();
  return (
    <LayoutShell
      navItems={navItems}
      userName={client.name}
      userRole="Cliente"
      initials={client.initials}
      color={client.color ?? "#2563eb"}
      profileTo="/client/profile"
    />
  );
}
