import { useState } from 'react';
import { Armchair, Home } from 'lucide-react';
import type { FurnitureItem, RoomConfig, Unit } from '../types/planner';
import { RoomConfigPanel } from './RoomConfigPanel';
import { CatalogPanel } from './CatalogPanel';

interface SidebarProps {
  room: RoomConfig;
  unit: Unit;
  onUnitChange: (unit: Unit) => void;
  onUpdateRoom: (updater: (prev: RoomConfig) => RoomConfig) => void;
  items: FurnitureItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string | null) => void;
  onTogglePlaced: (id: string) => void;
  onUpdateDimensions: (id: string, widthCm: number, lengthCm: number) => void;
  onRotateItem: (id: string) => void;
  onAddCustomItem: (name: string, widthCm: number, lengthCm: number) => void;
}

export function Sidebar({
  room,
  unit,
  onUnitChange,
  onUpdateRoom,
  items,
  selectedItemId,
  onSelectItem,
  onTogglePlaced,
  onUpdateDimensions,
  onRotateItem,
  onAddCustomItem,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'room' | 'catalog'>('room');
  const placedCount = items.filter((item) => item.isPlaced).length;

  return (
    <aside className="flex w-80 shrink-0 flex-col border-r border-slate-800 bg-slate-950/90 lg:w-88">
      <div className="grid grid-cols-2 gap-1 border-b border-slate-800 p-2">
        <button
          type="button"
          onClick={() => setActiveTab('room')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === 'room'
              ? 'bg-slate-800 text-sky-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          <span>Habitación</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === 'catalog'
              ? 'bg-slate-800 text-sky-300 shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Armchair className="h-3.5 w-3.5" />
          <span>Catálogo ({placedCount}/{items.length})</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5">
        {activeTab === 'room' ? (
          <RoomConfigPanel
            room={room}
            unit={unit}
            onUnitChange={onUnitChange}
            onUpdateRoom={onUpdateRoom}
          />
        ) : (
          <CatalogPanel
            items={items}
            selectedItemId={selectedItemId}
            onSelectItem={onSelectItem}
            onTogglePlaced={onTogglePlaced}
            onUpdateDimensions={onUpdateDimensions}
            onRotateItem={onRotateItem}
            onAddCustomItem={onAddCustomItem}
          />
        )}
      </div>
    </aside>
  );
}
