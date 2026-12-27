import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import type { TrainerProfile } from "../../types";
import { useAuth } from "./authContext";

interface RequireProfileProps {
  profile: TrainerProfile | TrainerProfile[];
  children: ReactNode;
}

/**
 * Restringe una sección del portal de entrenador a uno o varios perfiles.
 * El acceso directo por URL queda bloqueado para el resto de perfiles.
 */
export function RequireProfile({ profile, children }: RequireProfileProps) {
  const { role, trainerProfile } = useAuth();
  const allowed = Array.isArray(profile) ? profile : [profile];

  if (role === "trainer" && (!trainerProfile || !allowed.includes(trainerProfile))) {
    return <Navigate to="/trainer/dashboard" replace />;
  }

  return <>{children}</>;
}
