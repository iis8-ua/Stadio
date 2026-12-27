import { BackButton } from "../../components/BackButton";
import { ClientMeasurements } from "../../components/ClientMeasurements";

export function ClientMeasuresPage() {
  return (
    <div className="space-y-5">
      <BackButton />
      <ClientMeasurements />
    </div>
  );
}
