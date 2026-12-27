import { Badge } from "../Badge";
import { SPORT_INFO } from "../../features/sports/sportsConfig";
import { sportRatingLabel, useSportsLevels } from "../../features/sports/sportsLevels";
import { useSportsProfile } from "../../features/sports/sportsProfile";
import type { SportType } from "../../types";

interface PlayerLevelBadgeProps {
  clientId: string;
  sport: SportType;
  showSport?: boolean;
}

export function PlayerLevelBadge({
  clientId,
  sport,
  showSport = false,
}: PlayerLevelBadgeProps) {
  const profile = useSportsProfile(clientId, sport);
  const levels = useSportsLevels(sport);
  const prefix = showSport ? `${SPORT_INFO[sport].name} · ` : "";
  if (!profile.questionnaireDone) {
    return <Badge variant="neutral">{prefix}Sin nivel</Badge>;
  }
  return (
    <Badge variant="info">
      {prefix}
      {sportRatingLabel(sport, profile.rating, levels)}
    </Badge>
  );
}
