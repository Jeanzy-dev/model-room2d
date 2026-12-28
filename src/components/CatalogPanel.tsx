import { useState } from 'react';
import { MinusCircle, Plus, PlusCircle, RotateCw } from 'lucide-react';
import type { FurnitureItem } from '../types/planner';

interface CatalogPanelProps {
  items: FurnitureItem[];
  selectedItemId: string | null;
  onSelectItem: (id: string | null) => void;
  onTogglePlaced: (id: string) => void;
  onUpdateDimensions: (id: string, widthCm: number, lengthCm: number) => void;
  onRotateItem: (id: string) => void;
  onAddCustomItem: (name: string, widthCm: number, lengthCm: number) => void;
}

export function CatalogPanel({
  items,
  selectedItemId,
  onSelectItem,
  onTogglePlaced,
  onUpdateDimensions,
  onRotateItem,
  onAddCustomItem,
}: CatalogPanelProps) {
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customWidth, setCustomWidth] = useState(80);
  const [customLength, setCustomLength] = useState(50);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onAddCustomItem(
      trimmed,
      Math.max(10, Math.min(500, customWidth || 60)),
      Math.max(10, Math.min(500, customLength || 60)),
    );
    setCustomName('');
    setCustomWidth(80);
    setCustomLength(50);
    setShowCustomForm(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] text-slate-400">
          Edita medidas en cm y agrega muebles al plano.
        </p>
        <button
          type="button"
          onClick={() => setShowCustomForm((prev) => !prev)}
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-slate-700"
        >
          <Plus className="h-3 w-3" />
          <span>Nuevo</span>
        </button>
      </div>

      {showCustomForm && (
        <form
          onSubmit={handleCreateCustom}
          className="space-y-2 rounded-xl border border-sky-500/30 bg-slate-900/90 p-3"
        >
          <input
            type="text"
            placeholder="Nombre del mueble (ej. Silla gamer)"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
            required
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-0.5 block text-[10px] text-slate-400">Ancho (cm)</span>
              <input
                type="number"
                min={10}
                max={500}
                value={customWidth}
                onChange={(e) => setCustomWidth(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
            <label className="block">
              <span className="mb-0.5 block text-[10px] text-slate-400">Largo (cm)</span>
              <input
                type="number"
                min={10}
                max={500}
                value={customLength}
                onChange={(e) => setCustomLength(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
              />
            </label>
          </div>
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="rounded-lg px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              Crear
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {items.map((item) => {
          const isSelected = item.id === selectedItemId;

          return (
            <div
              key={item.id}
              onClick={() => {
                if (item.isPlaced) {
                  onSelectItem(item.id);
                }
              }}
              className={`rounded-xl border p-3 transition ${
                isSelected
                  ? 'border-sky-500/70 bg-sky-500/10'
                  : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
              } ${item.isPlaced ? 'cursor-pointer' : ''}`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-white/20"
                    style={{ backgroundColor: item.color }}
                  />
                  <div>
                    <h3 className="text-xs font-semibold text-slate-100">
                      {item.name}
                    </h3>
                    {item.allowOverlap && (
                      <span className="inline-block text-[10px] text-indigo-300">
                        Superponible (sobre escritorio o piso)
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {item.isPlaced && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRotateItem(item.id);
                      }}
                      title="Rotar 90°"
                      className="rounded-lg border border-slate-700 bg-slate-800 p-1 text-slate-300 transition hover:bg-slate-700 hover:text-sky-300"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePlaced(item.id);
                    }}
                    className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                      item.isPlaced
                        ? 'bg-slate-800 text-slate-300 hover:bg-rose-500/20 hover:text-rose-300'
                        : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30'
                    }`}
                  >
                    {item.isPlaced ? (
                      <>
                        <MinusCircle className="h-3 w-3" />
                        <span>Quitar</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="h-3 w-3" />
                        <span>Añadir</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div
                className="grid grid-cols-2 gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <label className="block">
                  <span className="mb-0.5 block text-[10px] text-slate-400">
                    Ancho (cm)
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={item.widthCm}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isNaN(val)) return;
                      onUpdateDimensions(
                        item.id,
                        Math.max(10, Math.min(500, val)),
                        item.lengthCm,
                      );
                    }}
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-0.5 block text-[10px] text-slate-400">
                    Largo (cm)
                  </span>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={item.lengthCm}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isNaN(val)) return;
                      onUpdateDimensions(
                        item.id,
                        item.widthCm,
                        Math.max(10, Math.min(500, val)),
                      );
                    }}
                    className="w-full rounded-lg border border-slate-700/80 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
