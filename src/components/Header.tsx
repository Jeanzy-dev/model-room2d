import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Grid3X3,
  RotateCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { FurnitureItem } from '../types/planner';

interface HeaderProps {
  gridSizeCm: number;
  onGridSizeChange: (size: number) => void;
  selectedItem: FurnitureItem | null;
  onRotateSelected: () => void;
  onRemoveSelected: () => void;
  onResetLayout: () => void;
  onExportPng: () => void;
  collisionCount: number;
  doorBlocked: boolean;
}

export function Header({
  gridSizeCm,
  onGridSizeChange,
  selectedItem,
  onRotateSelected,
  onRemoveSelected,
  onResetLayout,
  onExportPng,
  collisionCount,
  doorBlocked,
}: HeaderProps) {
  const hasAlert = collisionCount > 0 || doorBlocked;

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/95 px-4 backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
          <Grid3X3 className="h-4 w-4" />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight text-slate-100">
            Planificador de Habitación 2D
          </h1>
          <p className="text-[11px] text-slate-400">
            Vista en planta a escala real · Guardado automático
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Estado de colisiones */}
        <div
          className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium md:flex ${
            hasAlert
              ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/40'
              : 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/30'
          }`}
        >
          {hasAlert ? (
            <>
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              <span>
                {doorBlocked
                  ? 'Puerta bloqueada'
                  : 'Superposición detectada'}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Sin colisiones</span>
            </>
          )}
        </div>

        {/* Ajuste a cuadrícula */}
        <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-0.5 text-xs">
          <span className="px-2 text-slate-400">Cuadrícula:</span>
          {[0, 5, 10].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => onGridSizeChange(size)}
              className={`rounded-md px-2 py-1 font-medium transition ${
                gridSizeCm === size
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {size === 0 ? 'Libre' : `${size} cm`}
            </button>
          ))}
        </div>

        {/* Acciones rápidas sobre el mueble seleccionado */}
        {selectedItem && (
          <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
            <button
              type="button"
              onClick={onRotateSelected}
              title="Rotar 90° (Tecla R)"
              className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
            >
              <RotateCw className="h-3.5 w-3.5 text-sky-400" />
              <span className="hidden sm:inline">Rotar (R)</span>
            </button>
            <button
              type="button"
              onClick={onRemoveSelected}
              title="Quitar del plano (Supr)"
              className="flex items-center gap-1.5 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quitar</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 border-l border-slate-800 pl-2">
          <button
            type="button"
            onClick={onResetLayout}
            title="Reiniciar distribución de muebles"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Reiniciar</span>
          </button>
          <button
            type="button"
            onClick={onExportPng}
            title="Descargar imagen PNG del plano"
            className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar PNG</span>
          </button>
        </div>
      </div>
    </header>
  );
}
