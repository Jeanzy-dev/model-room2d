import { DoorOpen, Maximize2 } from 'lucide-react';
import type { DoorSwing, RoomConfig, Unit, Wall } from '../types/planner';
import { getWallLengthCm } from '../utils/geometry';

interface RoomConfigPanelProps {
  room: RoomConfig;
  unit: Unit;
  onUnitChange: (unit: Unit) => void;
  onUpdateRoom: (updater: (prev: RoomConfig) => RoomConfig) => void;
}

const WALL_OPTIONS: { value: Wall; label: string }[] = [
  { value: 'top', label: 'Norte (Arriba)' },
  { value: 'bottom', label: 'Sur (Abajo)' },
  { value: 'left', label: 'Oeste (Izq.)' },
  { value: 'right', label: 'Este (Der.)' },
];

export function RoomConfigPanel({
  room,
  unit,
  onUnitChange,
  onUpdateRoom,
}: RoomConfigPanelProps) {
  const formatVal = (cm: number) =>
    unit === 'm' ? Number((cm / 100).toFixed(2)) : Math.round(cm);

  const handleDimensionChange = (field: 'widthCm' | 'lengthCm', rawValue: string) => {
    const parsed = parseFloat(rawValue);
    if (Number.isNaN(parsed)) return;
    const cm = unit === 'm' ? Math.round(parsed * 100) : Math.round(parsed);
    const clamped = Math.min(Math.max(cm, 80), 2000);
    onUpdateRoom((prev) => ({
      ...prev,
      [field]: clamped,
    }));
  };

  const wallLength = getWallLengthCm(room.door.wall, room);
  const maxOffset = Math.max(0, wallLength - room.door.widthCm);
  const areaM2 = ((room.widthCm * room.lengthCm) / 10000).toFixed(2);

  return (
    <div className="space-y-5">
      {/* Dimensiones de la habitación */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Maximize2 className="h-4 w-4 text-sky-400" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Dimensiones del Cuarto
            </h2>
          </div>

          <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
            {(['cm', 'm'] as Unit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => onUnitChange(u)}
                className={`rounded-md px-2 py-0.5 font-medium transition ${
                  unit === u
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-400">
              Ancho ({unit})
            </span>
            <input
              type="number"
              step={unit === 'm' ? '0.05' : '5'}
              min={unit === 'm' ? '0.8' : '80'}
              max={unit === 'm' ? '20' : '2000'}
              value={formatVal(room.widthCm)}
              onChange={(e) => handleDimensionChange('widthCm', e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none transition focus:border-sky-500"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] text-slate-400">
              Largo ({unit})
            </span>
            <input
              type="number"
              step={unit === 'm' ? '0.05' : '5'}
              min={unit === 'm' ? '0.8' : '80'}
              max={unit === 'm' ? '20' : '2000'}
              value={formatVal(room.lengthCm)}
              onChange={(e) => handleDimensionChange('lengthCm', e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none transition focus:border-sky-500"
            />
          </label>
        </div>

        <div className="mt-2.5 flex items-center justify-between rounded-lg bg-slate-950/60 px-2.5 py-1.5 text-xs text-slate-400">
          <span>Superficie total</span>
          <span className="font-mono font-semibold text-slate-200">{areaM2} m²</span>
        </div>
      </section>

      {/* Selector manual de puerta */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
        <div className="mb-3 flex items-center gap-2">
          <DoorOpen className="h-4 w-4 text-amber-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Ubicación de la Puerta
          </h2>
        </div>

        <div className="space-y-3">
          <div>
            <span className="mb-1.5 block text-[11px] text-slate-400">
              Pared de la puerta
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {WALL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onUpdateRoom((prev) => ({
                      ...prev,
                      door: { ...prev.door, wall: opt.value },
                    }))
                  }
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    room.door.wall === opt.value
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700/80 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] text-slate-400">
                Ancho puerta (cm)
              </span>
              <input
                type="number"
                step={5}
                min={50}
                max={Math.max(60, wallLength)}
                value={room.door.widthCm}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isNaN(val)) return;
                  onUpdateRoom((prev) => ({
                    ...prev,
                    door: { ...prev.door, widthCm: val },
                  }));
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-500"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] text-slate-400">
                Distancia esquina (cm)
              </span>
              <input
                type="number"
                step={5}
                min={0}
                max={maxOffset}
                value={room.door.offsetCm}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (Number.isNaN(val)) return;
                  onUpdateRoom((prev) => ({
                    ...prev,
                    door: { ...prev.door, offsetCm: val },
                  }));
                }}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-amber-500"
              />
            </label>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
              <span>Deslizar sobre la pared</span>
              <span className="font-mono text-slate-300">{room.door.offsetCm} cm</span>
            </div>
            <input
              type="range"
              min={0}
              max={maxOffset}
              step={1}
              value={room.door.offsetCm}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                onUpdateRoom((prev) => ({
                  ...prev,
                  door: { ...prev.door, offsetCm: val },
                }));
              }}
              className="w-full accent-amber-400"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] text-slate-400">
              Sentido de apertura
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { value: 'inward', label: 'Hacia adentro' },
                  { value: 'outward', label: 'Hacia afuera' },
                ] as { value: DoorSwing; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onUpdateRoom((prev) => ({
                      ...prev,
                      door: { ...prev.door, swing: opt.value },
                    }))
                  }
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    room.door.swing === opt.value
                      ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700/80 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
