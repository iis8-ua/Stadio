import { LayoutDashboard, Dumbbell, BookOpen, CalendarDays, CalendarClock, Megaphone, TrendingUp, Trophy, User, Users } from "lucide-react";
import { LayoutShell } from "./LayoutShell";

const navItems = [
  { to: "/client/dashboard", label: "Inicio", icon: LayoutDashboard },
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
  return (
    <LayoutShell
      navItems={navItems}
      title="STADIO"
      subtitle="Client Portal"
      userName="Israel"
      userRole="Cliente"
      initials="IS"
      color="#2563eb"
      profileTo="/client/profile"
    />
  );
}
