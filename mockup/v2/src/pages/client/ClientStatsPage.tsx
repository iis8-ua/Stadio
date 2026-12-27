import { BackButton } from "../../components/BackButton";
import { ClientProgress } from "./ClientProgress";

export function ClientStatsPage() {
  return (
    <div className="space-y-5">
      <BackButton />
      <ClientProgress />
    </div>
  );
}
