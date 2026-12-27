import { BackButton } from "../../components/BackButton";
import { ClientBookings } from "./ClientBookings";

export function ClientBookingsPage() {
  return (
    <div className="space-y-5">
      <BackButton />
      <ClientBookings showCalendar={false} />
    </div>
  );
}
