import { Avatar } from "./Avatar";
import { ProfileAvatar } from "./ProfileAvatar";
import { resolveCommunityIdentity } from "../features/profile/profileAvatarIdentity";

export function CommunityAvatar({
  userId,
  initials,
  size = "sm",
}: {
  userId: string;
  initials: string;
  size?: "sm" | "md" | "lg";
}) {
  const identity = resolveCommunityIdentity(userId);
  if (!identity) return <Avatar initials={initials} size={size} />;
  return (
    <ProfileAvatar
      kind={identity.kind}
      id={identity.id}
      initials={initials}
      size={size}
    />
  );
}
