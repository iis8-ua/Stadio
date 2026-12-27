import { useMemo, useState } from "react";
import { Field, Input, Select } from "./Input";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { EquipmentMultiSelect } from "./admin/EquipmentMultiSelect";
import { useEquipmentState } from "../features/facilities/facilitiesStore";
import { classTypes } from "../data/classes";
import { getClassMaterials, setClassMaterials } from "../features/classes/classMaterials";
import {
  saveClassSessionOverride,
  type ClassSessionOverride,
} from "../features/classes/classSessionOverrides";
import { useToast } from "../hooks/useToast";
import type { GymClass } from "../types";

const DURATIONS = ["30 min", "45 min", "50 min", "60 min", "75 min", "90 min"];
const ROOMS = ["Sala A", "Sala B", "Sala C", "Box", "Ring"];

interface ClassSessionEditModalProps {
  gymClass: GymClass | null;
  onClose: () => void;
}

export function ClassSessionEditModal({ gymClass, onClose }: ClassSessionEditModalProps) {
  if (!gymClass) return null;
  return <ClassSessionEditContent key={gymClass.id} gymClass={gymClass} onClose={onClose} />;
}

function ClassSessionEditContent({
  gymClass,
  onClose,
}: {
  gymClass: GymClass;
  onClose: () => void;
}) {
  const { notify } = useToast();
  const equipmentList = useEquipmentState();
  const [time, setTime] = useState(gymClass.time);
  const [duration, setDuration] = useState(gymClass.duration);
  const [room, setRoom] = useState(gymClass.room);
  const [capacity, setCapacity] = useState(String(gymClass.capacity));
  const [materials, setMaterials] = useState<string[]>(() =>
    getClassMaterials(gymClass.id, gymClass.materials ?? [])
  );

  const durationOptions = useMemo(
    () => (DURATIONS.includes(gymClass.duration) ? DURATIONS : [...DURATIONS, gymClass.duration]),
    [gymClass.duration]
  );
  const roomOptions = useMemo(
    () => (ROOMS.includes(gymClass.room) ? ROOMS : [...ROOMS, gymClass.room]),
    [gymClass.room]
  );
  const materialOptions = useMemo(() => {
    const names = new Set<string>();
    equipmentList.forEach((item) => names.add(item.name));
    classTypes.forEach((type) => (type.materials ?? []).forEach((material) => names.add(material)));
    (gymClass.materials ?? []).forEach((material) => names.add(material));
    return [...names].sort((a, b) => a.localeCompare(b, "es"));
  }, [equipmentList, gymClass.materials]);

  const save = () => {
    const capacityNumber = Number(capacity);
    if (!time.trim()) {
      notify("Indica una hora válida", "warning");
      return;
    }
    if (!Number.isFinite(capacityNumber) || !Number.isInteger(capacityNumber) || capacityNumber <= 0) {
      notify("Indica una capacidad válida", "warning");
      return;
    }
    if (capacityNumber < gymClass.booked) {
      notify(
        `La capacidad no puede ser inferior a las plazas ocupadas (${gymClass.booked})`,
        "warning"
      );
      return;
    }
    if (!room.trim()) {
      notify("Indica una sala válida", "warning");
      return;
    }

    const override: ClassSessionOverride = {
      time: time.trim(),
      duration: duration.trim(),
      room: room.trim(),
      capacity: capacityNumber,
      materials,
    };
    saveClassSessionOverride(gymClass.id, override);
    setClassMaterials(gymClass.id, materials);
    notify("Clase actualizada", "success");
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Editar clase">
      <div className="space-y-3">
        <div className="rounded-xl bg-stadio-gray-light/60 px-3 py-2.5 text-xs text-stadio-gray-dark dark:bg-white/5 dark:text-white/60">
          <p className="font-bold text-stadio-black dark:text-white">{gymClass.name}</p>
          <p className="mt-0.5">
            {gymClass.date} · {gymClass.trainer} · {gymClass.booked}/{gymClass.capacity} plazas
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Hora">
            <Input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
          </Field>
          <Field label="Duración">
            <Select value={duration} onChange={(event) => setDuration(event.target.value)}>
              {durationOptions.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Sala">
            <Select value={room} onChange={(event) => setRoom(event.target.value)}>
              {roomOptions.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
          </Field>
          <Field label="Capacidad">
            <Input
              type="number"
              min={Math.max(1, gymClass.booked)}
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
            />
          </Field>
        </div>

        <Field label="Material / Equipamiento">
          <EquipmentMultiSelect
            options={materialOptions}
            value={materials}
            onChange={setMaterials}
            emptyMessage="No hay materiales disponibles."
          />
        </Field>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Guardar cambios</Button>
        </div>
      </div>
    </Modal>
  );
}
