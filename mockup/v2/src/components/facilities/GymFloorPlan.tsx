import { useEffect, useRef, useState } from "react";
import {
  Circle,
  Group,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
  Transformer,
} from "react-konva";
import type Konva from "konva";
import { Maximize2, Minus, Plus } from "lucide-react";
import type { Equipment, EquipmentStatus } from "../../types";
import {
  FLOOR_HEIGHT,
  FLOOR_WIDTH,
  FLOOR_ZONES,
  STATUS_COLORS,
  zoneNameForPoint,
  type FloorPlacement,
} from "../../features/facilities/floorPlanData";
import type { OccupancyRecord } from "../../features/facilities/occupancyData";

const MACHINE_WIDTH = 112;
const MACHINE_HEIGHT = 64;
const MIN_SCALE = 0.35;
const MAX_SCALE = 2.6;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

type FloorPlanMode = "equipment" | "occupancy";

interface GymFloorPlanProps {
  equipment: Equipment[];
  placements: FloorPlacement[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  editing: boolean;
  showGrid: boolean;
  highlightStatus: EquipmentStatus | null;
  onPlacementsChange: (placements: FloorPlacement[]) => void;
  mode: FloorPlanMode;
  occupancy: OccupancyRecord | null;
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string | null) => void;
}

export function GymFloorPlan({
  equipment,
  placements,
  selectedId,
  onSelect,
  editing,
  showGrid,
  highlightStatus,
  onPlacementsChange,
  mode,
  occupancy,
  selectedZoneId,
  onSelectZone,
}: GymFloorPlanProps) {
  const occupancyMode = mode === "occupancy";
  const occupancyCounts = occupancy
    ? FLOOR_ZONES.map((zone) => occupancy.zones[zone.id] ?? 0)
    : [];
  const maxOccupancy = Math.max(...occupancyCounts, 1);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const nodeRefs = useRef(new Map<string, Konva.Group>());
  const didInitialFit = useRef(false);

  const [size, setSize] = useState({ width: 900, height: 520 });
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });

  const fitView = () => {
    const scale = Math.min(size.width / FLOOR_WIDTH, size.height / FLOOR_HEIGHT) * 0.94;
    setView({
      scale,
      x: (size.width - FLOOR_WIDTH * scale) / 2,
      y: (size.height - FLOOR_HEIGHT * scale) / 2,
    });
  };

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setSize({
        width: Math.max(320, Math.round(rect.width)),
        height: Math.max(320, Math.round(rect.height)),
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!didInitialFit.current || size.width > 0) {
      fitView();
      didInitialFit.current = true;
    }
    // Solo se recentra al cambiar el tamaño del contenedor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  useEffect(() => {
    const transformer = transformerRef.current;
    const node = selectedId ? nodeRefs.current.get(selectedId) : undefined;
    if (transformer && node && editing) {
      transformer.nodes([node]);
    } else {
      transformer?.nodes([]);
    }
    transformer?.getLayer()?.batchDraw();
  }, [selectedId, editing, placements]);

  const zoomBy = (factor: number) => {
    const nextScale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
    const center = { x: size.width / 2, y: size.height / 2 };
    const worldPoint = {
      x: (center.x - view.x) / view.scale,
      y: (center.y - view.y) / view.scale,
    };
    setView({
      scale: nextScale,
      x: center.x - worldPoint.x * nextScale,
      y: center.y - worldPoint.y * nextScale,
    });
  };

  const handleWheel = (event: Konva.KonvaEventObject<WheelEvent>) => {
    event.evt.preventDefault();
    const stage = stageRef.current;
    const pointer = stage?.getPointerPosition();
    if (!pointer) return;

    const oldScale = view.scale;
    const factor = event.evt.deltaY > 0 ? 1 / 1.08 : 1.08;
    const nextScale = clamp(oldScale * factor, MIN_SCALE, MAX_SCALE);
    const worldPoint = {
      x: (pointer.x - view.x) / oldScale,
      y: (pointer.y - view.y) / oldScale,
    };

    setView({
      scale: nextScale,
      x: pointer.x - worldPoint.x * nextScale,
      y: pointer.y - worldPoint.y * nextScale,
    });
  };

  const handleStageDragEnd = (event: Konva.KonvaEventObject<DragEvent>) => {
    setView((current) => ({ ...current, x: event.target.x(), y: event.target.y() }));
  };

  const handleStageClick = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    if (event.target !== event.target.getStage()) return;
    if (occupancyMode) onSelectZone(null);
    else onSelect(null);
  };

  const updatePlacement = (next: FloorPlacement) => {
    onPlacementsChange(
      placements.map((placement) =>
        placement.equipmentId === next.equipmentId ? next : placement
      )
    );
  };

  const registerNode = (id: string, node: Konva.Group | null) => {
    if (node) nodeRefs.current.set(id, node);
    else nodeRefs.current.delete(id);
  };

  const placed = placements.filter((placement) => placement.placed);
  const equipmentById = new Map(equipment.map((item) => [item.id, item]));

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-slate-50">
      <div ref={containerRef} className="h-full w-full" />

      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        x={view.x}
        y={view.y}
        draggable
        onDragEnd={handleStageDragEnd}
        onWheel={handleWheel}
        onClick={handleStageClick}
        onTap={handleStageClick}
        className="absolute inset-0"
      >
        <Layer>
          <Group scaleX={view.scale} scaleY={view.scale}>
            <Rect
              x={0}
              y={0}
              width={FLOOR_WIDTH}
              height={FLOOR_HEIGHT}
              fill="#f8fafc"
              cornerRadius={18}
              shadowColor="#0f172a"
              shadowBlur={18}
              shadowOpacity={0.08}
              listening={false}
            />

            {FLOOR_ZONES.map((zone) => {
              if (!occupancyMode) {
                return (
                  <Group key={zone.id} listening={false}>
                    <Rect
                      x={zone.x}
                      y={zone.y}
                      width={zone.width}
                      height={zone.height}
                      fill={zone.fill}
                      stroke={zone.stroke}
                      strokeWidth={1.5}
                      dash={[8, 6]}
                      cornerRadius={12}
                    />
                    <Text
                      x={zone.x + 12}
                      y={zone.y + 10}
                      text={zone.name}
                      fontSize={12}
                      fontStyle="bold"
                      fill="#64748b"
                    />
                  </Group>
                );
              }

              const count = occupancy?.zones[zone.id];
              const hasData = typeof count === "number";
              const intensity = hasData ? count / maxOccupancy : 0;
              const selected = selectedZoneId === zone.id;
              const fill = !hasData
                ? "#f1f5f9"
                : count === 0
                  ? "rgba(215, 25, 32, 0.08)"
                  : `rgba(215, 25, 32, ${0.14 + intensity * 0.48})`;

              return (
                <Group
                  key={zone.id}
                  onClick={(event) => {
                    event.cancelBubble = true;
                    onSelectZone(zone.id);
                  }}
                  onTap={(event) => {
                    event.cancelBubble = true;
                    onSelectZone(zone.id);
                  }}
                >
                  <Rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.width}
                    height={zone.height}
                    fill={fill}
                    stroke={selected ? "#7f1d1d" : hasData ? "#d71920" : "#cbd5e1"}
                    strokeWidth={selected ? 3.5 : 1.5}
                    shadowColor={selected ? "#d71920" : undefined}
                    shadowBlur={selected ? 10 : 0}
                    shadowOpacity={selected ? 0.45 : 0}
                    cornerRadius={12}
                  />
                  <Text
                    x={zone.x + 12}
                    y={zone.y + 10}
                    text={zone.name}
                    fontSize={12}
                    fontStyle="bold"
                    fill={hasData ? "#7f1d1d" : "#64748b"}
                  />
                  {hasData ? (
                    <>
                      <Text
                        x={zone.x}
                        y={zone.y + zone.height / 2 - 26}
                        width={zone.width}
                        text={String(count)}
                        align="center"
                        fontSize={30}
                        fontStyle="bold"
                        fill={count === 0 ? "#64748b" : "#7f1d1d"}
                      />
                      <Text
                        x={zone.x}
                        y={zone.y + zone.height / 2 + 8}
                        width={zone.width}
                        text="personas"
                        align="center"
                        fontSize={11}
                        fill="#7f1d1d"
                      />
                    </>
                  ) : (
                    <Text
                      x={zone.x}
                      y={zone.y + zone.height / 2 - 8}
                      width={zone.width}
                      text="Sin datos"
                      align="center"
                      fontSize={14}
                      fontStyle="bold"
                      fill="#94a3b8"
                    />
                  )}
                </Group>
              );
            })}

            {!occupancyMode && showGrid && <FloorGrid />}

            {!occupancyMode &&
              placed.map((placement) => {
                const item = equipmentById.get(placement.equipmentId);
                if (!item) return null;
                return (
                  <FloorMachine
                    key={placement.equipmentId}
                    equipment={item}
                    placement={placement}
                    selected={selectedId === placement.equipmentId}
                    editing={editing}
                    highlightStatus={highlightStatus}
                    onSelect={onSelect}
                    onChange={updatePlacement}
                    registerNode={registerNode}
                  />
                );
              })}

            {!occupancyMode && editing && (
              <Transformer
                ref={transformerRef}
                rotateEnabled
                resizeEnabled={false}
                enabledAnchors={[]}
                borderStroke="#d71920"
                borderStrokeWidth={1.5}
                anchorStroke="#d71920"
                anchorFill="#ffffff"
                anchorSize={9}
                rotateAnchorOffset={26}
              />
            )}
          </Group>
        </Layer>
      </Stage>

      <div className="absolute right-3 top-3 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => zoomBy(1.2)}
          aria-label="Acercar plano"
          className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-stadio-gray-dark shadow-sm hover:bg-stadio-gray-light dark:border-white/15 dark:bg-stadio-gray-dark dark:text-white dark:hover:bg-white/10"
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.2)}
          aria-label="Alejar plano"
          className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-stadio-gray-dark shadow-sm hover:bg-stadio-gray-light dark:border-white/15 dark:bg-stadio-gray-dark dark:text-white dark:hover:bg-white/10"
        >
          <Minus size={16} />
        </button>
        <button
          type="button"
          onClick={fitView}
          aria-label="Centrar plano"
          className="grid h-8 w-8 place-items-center rounded-lg border border-gray-200 bg-white text-stadio-gray-dark shadow-sm hover:bg-stadio-gray-light dark:border-white/15 dark:bg-stadio-gray-dark dark:text-white dark:hover:bg-white/10"
        >
          <Maximize2 size={16} />
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-3 left-3 max-w-[75%] rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-500 shadow-sm">
        {occupancyMode
          ? "Selecciona una zona · arrastra para mover · rueda o botones para zoom"
          : "Arrastra para mover · usa los botones o la rueda para zoom"}
      </p>
    </div>
  );
}

function FloorGrid() {
  const lines: React.ReactNode[] = [];
  for (let x = 0; x <= FLOOR_WIDTH; x += 50) {
    lines.push(
      <Line
        key={`v-${x}`}
        points={[x, 0, x, FLOOR_HEIGHT]}
        stroke="#e2e8f0"
        strokeWidth={1}
        listening={false}
      />
    );
  }
  for (let y = 0; y <= FLOOR_HEIGHT; y += 50) {
    lines.push(
      <Line
        key={`h-${y}`}
        points={[0, y, FLOOR_WIDTH, y]}
        stroke="#e2e8f0"
        strokeWidth={1}
        listening={false}
      />
    );
  }
  return <Group listening={false}>{lines}</Group>;
}

function FloorMachine({
  equipment,
  placement,
  selected,
  editing,
  highlightStatus,
  onSelect,
  onChange,
  registerNode,
}: {
  equipment: Equipment;
  placement: FloorPlacement;
  selected: boolean;
  editing: boolean;
  highlightStatus: EquipmentStatus | null;
  onSelect: (id: string) => void;
  onChange: (placement: FloorPlacement) => void;
  registerNode: (id: string, node: Konva.Group | null) => void;
}) {
  const color = STATUS_COLORS[equipment.status];
  const dimmed = highlightStatus !== null && equipment.status !== highlightStatus;
  const highlighted = highlightStatus !== null && equipment.status === highlightStatus;

  return (
    <Group
      ref={(node) => registerNode(equipment.id, node)}
      x={placement.x}
      y={placement.y}
      rotation={placement.rotation}
      draggable={editing}
      opacity={dimmed ? 0.28 : 1}
      onClick={(event) => {
        event.cancelBubble = true;
        onSelect(equipment.id);
      }}
      onTap={(event) => {
        event.cancelBubble = true;
        onSelect(equipment.id);
      }}
      onDragStart={(event) => {
        event.cancelBubble = true;
        onSelect(equipment.id);
      }}
      onDragEnd={(event) => {
        event.cancelBubble = true;
        const node = event.target;
        const x = node.x();
        const y = node.y();
        onChange({
          ...placement,
          x,
          y,
          zone: zoneNameForPoint(x, y) ?? placement.zone,
        });
      }}
      onTransformEnd={(event) => {
        event.cancelBubble = true;
        const node = event.target;
        node.scaleX(1);
        node.scaleY(1);
        const x = node.x();
        const y = node.y();
        onChange({
          ...placement,
          x,
          y,
          rotation: node.rotation(),
          zone: zoneNameForPoint(x, y) ?? placement.zone,
        });
      }}
    >
      {highlighted && (
        <Rect
          x={-MACHINE_WIDTH / 2 - 5}
          y={-MACHINE_HEIGHT / 2 - 5}
          width={MACHINE_WIDTH + 10}
          height={MACHINE_HEIGHT + 10}
          cornerRadius={12}
          stroke={color}
          strokeWidth={3}
          dash={[6, 4]}
          listening={false}
        />
      )}

      <Rect
        x={-MACHINE_WIDTH / 2}
        y={-MACHINE_HEIGHT / 2}
        width={MACHINE_WIDTH}
        height={MACHINE_HEIGHT}
        cornerRadius={8}
        fill="#ffffff"
        stroke={selected ? "#d71920" : color}
        strokeWidth={selected ? 3 : 2}
        shadowColor="#0f172a"
        shadowBlur={6}
        shadowOpacity={0.12}
        shadowOffsetY={2}
      />
      <Rect
        x={-MACHINE_WIDTH / 2}
        y={-MACHINE_HEIGHT / 2}
        width={MACHINE_WIDTH}
        height={6}
        cornerRadius={[8, 8, 0, 0]}
        fill={color}
      />
      <Circle x={MACHINE_WIDTH / 2 - 10} y={-MACHINE_HEIGHT / 2 + 15} radius={4} fill={color} />
      <MachineGlyph type={equipment.type} name={equipment.name} color="#374151" />
      <Text
        x={-MACHINE_WIDTH / 2}
        y={MACHINE_HEIGHT / 2 + 4}
        width={MACHINE_WIDTH}
        text={equipment.name}
        align="center"
        fontSize={9}
        fontStyle="bold"
        fill="#374151"
        ellipsis
        wrap="none"
      />
    </Group>
  );
}

function MachineGlyph({
  type,
  name,
  color,
}: {
  type: string;
  name: string;
  color: string;
}) {
  const lower = name.toLowerCase();

  if (type === "Cardio") {
    if (lower.includes("bicicleta") || lower.includes("elíptica")) {
      return (
        <Group listening={false}>
          <Circle x={-22} y={12} radius={11} stroke={color} strokeWidth={2} />
          <Circle x={22} y={12} radius={11} stroke={color} strokeWidth={2} />
          <Line points={[-22, 12, 0, -10, 22, 12]} stroke={color} strokeWidth={2} />
          <Line points={[0, -10, 0, -20]} stroke={color} strokeWidth={2} />
        </Group>
      );
    }
    if (lower.includes("remo")) {
      return (
        <Group listening={false}>
          <Rect x={-24} y={8} width={48} height={10} cornerRadius={3} fill={color} opacity={0.7} />
          <Circle x={-18} y={-8} radius={6} stroke={color} strokeWidth={2} />
          <Line points={[-18, -8, 18, 4]} stroke={color} strokeWidth={2} />
        </Group>
      );
    }
    return (
      <Group listening={false}>
        <Rect x={-26} y={8} width={52} height={12} cornerRadius={3} fill={color} opacity={0.7} />
        <Line points={[-20, 8, -8, -14, 14, -14]} stroke={color} strokeWidth={2} />
        <Line points={[14, -14, 14, -6]} stroke={color} strokeWidth={2} />
      </Group>
    );
  }

  if (type === "Banco") {
    return (
      <Group listening={false}>
        <Rect x={-26} y={-4} width={52} height={10} cornerRadius={3} fill={color} opacity={0.7} />
        <Line points={[-18, 6, -18, 18]} stroke={color} strokeWidth={2} />
        <Line points={[18, 6, 18, 18]} stroke={color} strokeWidth={2} />
      </Group>
    );
  }

  if (type === "Libre") {
    return (
      <Group listening={false}>
        <Line points={[-22, 0, 22, 0]} stroke={color} strokeWidth={4} />
        <Circle x={-26} y={0} radius={7} fill={color} />
        <Circle x={26} y={0} radius={7} fill={color} />
        <Circle x={-30} y={0} radius={4} fill={color} opacity={0.6} />
        <Circle x={30} y={0} radius={4} fill={color} opacity={0.6} />
      </Group>
    );
  }

  return (
    <Group listening={false}>
      <Rect x={-26} y={-16} width={52} height={32} cornerRadius={4} stroke={color} strokeWidth={2} />
      <Circle x={-14} y={-4} radius={6} stroke={color} strokeWidth={2} />
      <Line points={[-14, 2, -14, 14]} stroke={color} strokeWidth={2} />
      <Rect x={12} y={-10} width={8} height={20} cornerRadius={2} fill={color} opacity={0.6} />
    </Group>
  );
}
