import { BackButton } from "../../components/BackButton";
import { ClientCalendar } from "../../components/ClientCalendar";

export function ClientCalendarPage() {
  return (
    <div className="space-y-5">
      <BackButton />
      <ClientCalendar />
    </div>
  );
}
