import { useState } from "react";
import { Avatar } from "./Avatar";
import { useClientProfile } from "../features/profile/clientProfile";
import { useTrainerProfile, useUserProfile } from "../features/profile/userProfile";

export type ProfileAvatarKind = "client" | "employee" | "admin";

interface ProfileAvatarProps {
  kind: ProfileAvatarKind;
  /** Id del cliente o empleado. No se usa para admin. */
  id?: string;
  initials: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Avatar que resuelve la imagen de perfil desde el store correspondiente y
 * muestra las iniciales si el usuario no tiene foto o falla al cargarla.
 */
export function ProfileAvatar({ kind, id, initials, size = "md" }: ProfileAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const clientProfile = useClientProfile(kind === "client" ? id ?? "" : "__none__");
  const employeeProfile = useTrainerProfile(kind === "employee" ? id ?? "__none__" : "__none__");
  const adminProfile = useUserProfile("admin");

  const rawSrc =
    kind === "client"
      ? clientProfile.avatar
      : kind === "employee"
        ? employeeProfile.avatar
        : adminProfile.avatar;
  const src = rawSrc && rawSrc !== failedSrc ? rawSrc : undefined;

  return (
    <Avatar
      initials={initials}
      src={src}
      size={size}
      onError={() => setFailedSrc(rawSrc ?? null)}
    />
  );
}
