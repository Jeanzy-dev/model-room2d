import { useCallback, useMemo, useRef } from 'react';
import { CUSTOM_COLORS, DEFAULT_ITEMS, DEFAULT_ROOM } from './data/defaultData';
import { useLocalStorage } from './hooks/useLocalStorage';
import type { FurnitureItem, RoomConfig, Rotation, Unit } from './types/planner';
import {
  clampDoorToRoom,
  clampItemToRoom,
  detectCollisions,
  getEffectiveSize,
} from './utils/geometry';
import { exportSvgToPng } from './utils/exportPng';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { RoomCanvas } from './components/RoomCanvas';

export default function App() {
  const [room, setRoom] = useLocalStorage<RoomConfig>('room-planner-room-v1', DEFAULT_ROOM);
  const [items, setItems] = useLocalStorage<FurnitureItem[]>('room-planner-items-v1', DEFAULT_ITEMS);
  const [unit, setUnit] = useLocalStorage<Unit>('room-planner-unit-v1', 'cm');
  const [selectedItemId, setSelectedItemId] = useLocalStorage<string | null>(
    'room-planner-selected-v1',
    null,
  );

  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleUpdateRoom = useCallback(
    (updater: (prev: RoomConfig) => RoomConfig) => {
      setRoom((prev) => {
        const next = updater(prev);
        const clampedRoom: RoomConfig = {
          ...next,
          door: clampDoorToRoom(next.door, next),
        };
        setItems((prevItems) =>
          prevItems.map((item) =>
            item.isPlaced ? clampItemToRoom(item, clampedRoom) : item,
          ),
        );
        return clampedRoom;
      });
    },
    [setRoom, setItems],
  );

  const handleTogglePlaced = useCallback(
    (id: string) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          if (item.isPlaced) {
            if (selectedItemId === id) {
              setSelectedItemId(null);
            }
            return { ...item, isPlaced: false };
          }
          const eff = getEffectiveSize(item);
          const centeredX = Math.max(0, Math.round((room.widthCm - eff.widthCm) / 2));
          const centeredY = Math.max(0, Math.round((room.lengthCm - eff.lengthCm) / 2));
          const placedItem = clampItemToRoom(
            { ...item, isPlaced: true, xCm: centeredX, yCm: centeredY },
            room,
          );
          setSelectedItemId(id);
          return placedItem;
        }),
      );
    },
    [room, selectedItemId, setItems, setSelectedItemId],
  );

  const handleUpdateDimensions = useCallback(
    (id: string, widthCm: number, lengthCm: number) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const updated = { ...item, widthCm, lengthCm };
          return updated.isPlaced ? clampItemToRoom(updated, room) : updated;
        }),
      );
    },
    [room, setItems],
  );

  const handleMoveItem = useCallback(
    (id: string, xCm: number, yCm: number) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, xCm, yCm } : item)),
      );
    },
    [setItems],
  );

  const handleRotateItem = useCallback(
    (id: string) => {
      setItems((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextRotation = (((item.rotation + 90) % 360) as Rotation);
          return clampItemToRoom({ ...item, rotation: nextRotation }, room);
        }),
      );
    },
    [room, setItems],
  );

  const handleRemoveItem = useCallback(
    (id: string) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isPlaced: false } : item)),
      );
      if (selectedItemId === id) {
        setSelectedItemId(null);
      }
    },
    [selectedItemId, setItems, setSelectedItemId],
  );

  const handleAddCustomItem = useCallback(
    (name: string, widthCm: number, lengthCm: number) => {
      const id = `CUSTOM-${Date.now()}`;
      const color = CUSTOM_COLORS[items.length % CUSTOM_COLORS.length];
      const newItem: FurnitureItem = clampItemToRoom(
        {
          id,
          name,
          kind: 'custom',
          widthCm,
          lengthCm,
          xCm: Math.max(0, Math.round((room.widthCm - widthCm) / 2)),
          yCm: Math.max(0, Math.round((room.lengthCm - lengthCm) / 2)),
          rotation: 0,
          color,
          isPlaced: true,
          allowOverlap: false,
        },
        room,
      );
      setItems((prev) => [...prev, newItem]);
      setSelectedItemId(id);
    },
    [items.length, room, setItems, setSelectedItemId],
  );

  const handleResetLayout = useCallback(() => {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        isPlaced: false,
        rotation: 0,
      })),
    );
    setSelectedItemId(null);
  }, [setItems, setSelectedItemId]);

  const handleExportPng = useCallback(async () => {
    if (!svgRef.current) return;
    await exportSvgToPng(
      svgRef.current,
      `habitacion-${room.widthCm}x${room.lengthCm}cm.png`,
    );
  }, [room.widthCm, room.lengthCm]);

  const { collidingItemIds, doorBlocked } = useMemo(
    () => detectCollisions(items, room),
    [items, room],
  );

  const selectedItem =
    items.find((item) => item.id === selectedItemId && item.isPlaced) ?? null;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <Header
        gridSizeCm={room.gridSizeCm}
        onGridSizeChange={(gridSizeCm) =>
          handleUpdateRoom((prev) => ({ ...prev, gridSizeCm }))
        }
        selectedItem={selectedItem}
        onRotateSelected={() => selectedItem && handleRotateItem(selectedItem.id)}
        onRemoveSelected={() => selectedItem && handleRemoveItem(selectedItem.id)}
        onResetLayout={handleResetLayout}
        onExportPng={handleExportPng}
        collisionCount={collidingItemIds.size}
        doorBlocked={doorBlocked}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          room={room}
          unit={unit}
          onUnitChange={setUnit}
          onUpdateRoom={handleUpdateRoom}
          items={items}
          selectedItemId={selectedItemId}
          onSelectItem={setSelectedItemId}
          onTogglePlaced={handleTogglePlaced}
          onUpdateDimensions={handleUpdateDimensions}
          onRotateItem={handleRotateItem}
          onAddCustomItem={handleAddCustomItem}
        />

        <RoomCanvas
          room={room}
          items={items}
          selectedItemId={selectedItemId}
          collidingItemIds={collidingItemIds}
          doorBlocked={doorBlocked}
          svgRef={svgRef}
          onSelectItem={setSelectedItemId}
          onMoveItem={handleMoveItem}
          onRotateItem={handleRotateItem}
          onRemoveItem={handleRemoveItem}
        />
      </div>
    </div>
  );
}
