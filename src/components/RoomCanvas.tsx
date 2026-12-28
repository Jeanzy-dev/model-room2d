import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCw, Trash2 } from 'lucide-react';
import type { FurnitureItem, RoomConfig } from '../types/planner';
import {
  clampItemToRoom,
  getDoorGeometry,
  getEffectiveSize,
  snapValue,
} from '../utils/geometry';
import { FurnitureNode } from './FurnitureNode';

interface RoomCanvasProps {
  room: RoomConfig;
  items: FurnitureItem[];
  selectedItemId: string | null;
  collidingItemIds: Set<string>;
  doorBlocked: boolean;
  svgRef: React.RefObject<SVGSVGElement | null>;
  onSelectItem: (id: string | null) => void;
  onMoveItem: (id: string, xCm: number, yCm: number) => void;
  onRotateItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
}

interface DragState {
  id: string;
  startClientX: number;
  startClientY: number;
  startXCm: number;
  startYCm: number;
}

export function RoomCanvas({
  room,
  items,
  selectedItemId,
  collidingItemIds,
  doorBlocked,
  svgRef,
  onSelectItem,
  onMoveItem,
  onRotateItem,
  onRemoveItem,
}: RoomCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState({ width: 900, height: 680 });
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setViewport({ width, height });
        }
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Atajos de teclado: R para rotar, Supr/Backspace para quitar del plano, Esc para deseleccionar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (!selectedItemId) return;

      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onRotateItem(selectedItemId);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onRemoveItem(selectedItemId);
      } else if (e.key === 'Escape') {
        onSelectItem(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedItemId, onRotateItem, onRemoveItem, onSelectItem]);

  // Calcular factor único de escala (px/cm) considerando margen para cotas y puerta exterior
  const outwardExtraCm = room.door.swing === 'outward' ? room.door.widthCm : 0;
  const paddingPx = 68;
  const availW = Math.max(240, viewport.width - paddingPx * 2);
  const availH = Math.max(240, viewport.height - paddingPx * 2);

  const totalLogicalW = room.widthCm + outwardExtraCm;
  const totalLogicalH = room.lengthCm + outwardExtraCm;
  const pxPerCm = Math.min(availW / totalLogicalW, availH / totalLogicalH);

  const roomWPx = room.widthCm * pxPerCm;
  const roomLPx = room.lengthCm * pxPerCm;
  const originX = (viewport.width - roomWPx) / 2;
  const originY = (viewport.height - roomLPx) / 2;

  const doorGeom = useMemo(() => getDoorGeometry(room.door, room), [room]);

  // Ordenar capas: muebles normales abajo, allowOverlap (Torre PC) arriba, seleccionado al frente de su capa
  const placedItems = useMemo(() => {
    return items
      .filter((item) => item.isPlaced)
      .sort((a, b) => {
        if (a.allowOverlap !== b.allowOverlap) {
          return a.allowOverlap ? 1 : -1;
        }
        if (a.id === selectedItemId) return 1;
        if (b.id === selectedItemId) return -1;
        return 0;
      });
  }, [items, selectedItemId]);

  const selectedItem = placedItems.find((i) => i.id === selectedItemId) ?? null;

  const handleItemPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    item: FurnitureItem,
  ) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    onSelectItem(item.id);
    setDragState({
      id: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startXCm: item.xCm,
      startYCm: item.yCm,
    });
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState) return;
    const item = items.find((i) => i.id === dragState.id);
    if (!item) return;

    const dxCm = (e.clientX - dragState.startClientX) / pxPerCm;
    const dyCm = (e.clientY - dragState.startClientY) / pxPerCm;

    const rawX = snapValue(dragState.startXCm + dxCm, room.gridSizeCm);
    const rawY = snapValue(dragState.startYCm + dyCm, room.gridSizeCm);

    const clamped = clampItemToRoom({ ...item, xCm: rawX, yCm: rawY }, room);
    onMoveItem(item.id, clamped.xCm, clamped.yCm);
  };

  const handleSvgPointerUp = () => {
    setDragState(null);
  };

  // Líneas de cuadrícula cada 50 cm (o según gridSizeCm si >= 20)
  const gridStepCm = room.gridSizeCm >= 20 ? room.gridSizeCm : 50;
  const minorGridCm = room.gridSizeCm > 0 ? room.gridSizeCm : 10;

  // Posición del toolbar flotante sobre el mueble seleccionado
  const floatingToolbarPos = useMemo(() => {
    if (!selectedItem) return null;
    const eff = getEffectiveSize(selectedItem);
    const centerX = originX + (selectedItem.xCm + eff.widthCm / 2) * pxPerCm;
    const topY = originY + selectedItem.yCm * pxPerCm - 44;
    return {
      left: Math.max(80, Math.min(viewport.width - 80, centerX)),
      top: Math.max(12, topY),
    };
  }, [selectedItem, originX, originY, pxPerCm, viewport.width]);

  return (
    <main
      ref={containerRef}
      className="relative flex-1 overflow-hidden bg-slate-950"
      style={{
        backgroundImage:
          'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.12) 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }}
    >
      <svg
        ref={svgRef}
        width={viewport.width}
        height={viewport.height}
        className="block h-full w-full select-none touch-none"
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onPointerDown={() => onSelectItem(null)}
      >
        <defs>
          <pattern
            id="room-minor-grid"
            width={minorGridCm * pxPerCm}
            height={minorGridCm * pxPerCm}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${minorGridCm * pxPerCm} 0 L 0 0 0 ${minorGridCm * pxPerCm}`}
              fill="none"
              stroke="rgba(148, 163, 184, 0.08)"
              strokeWidth={1}
            />
          </pattern>
          <pattern
            id="room-major-grid"
            width={gridStepCm * pxPerCm}
            height={gridStepCm * pxPerCm}
            patternUnits="userSpaceOnUse"
          >
            <rect
              width={gridStepCm * pxPerCm}
              height={gridStepCm * pxPerCm}
              fill="url(#room-minor-grid)"
            />
            <path
              d={`M ${gridStepCm * pxPerCm} 0 L 0 0 0 ${gridStepCm * pxPerCm}`}
              fill="none"
              stroke="rgba(148, 163, 184, 0.16)"
              strokeWidth={1}
            />
          </pattern>
        </defs>

        <g transform={`translate(${originX}, ${originY})`}>
          {/* Fondo de la habitación con cuadrícula arquitectónica */}
          <rect
            x={0}
            y={0}
            width={roomWPx}
            height={roomLPx}
            fill="#0f172a"
          />
          <rect
            x={0}
            y={0}
            width={roomWPx}
            height={roomLPx}
            fill="url(#room-major-grid)"
          />

          {/* Cotas numéricas de la habitación */}
          <g fill="#94a3b8" fontSize={11} fontFamily="monospace">
            {/* Cota superior (Ancho) */}
            <line
              x1={0}
              y1={-20}
              x2={roomWPx}
              y2={-20}
              stroke="#475569"
              strokeWidth={1}
            />
            <line x1={0} y1={-25} x2={0} y2={-15} stroke="#475569" strokeWidth={1} />
            <line
              x1={roomWPx}
              y1={-25}
              x2={roomWPx}
              y2={-15}
              stroke="#475569"
              strokeWidth={1}
            />
            <rect
              x={roomWPx / 2 - 34}
              y={-30}
              width={68}
              height={18}
              rx={4}
              fill="#020617"
            />
            <text x={roomWPx / 2} y={-18} textAnchor="middle" fill="#cbd5e1">
              {room.widthCm} cm
            </text>

            {/* Cota izquierda (Largo) */}
            <line
              x1={-22}
              y1={0}
              x2={-22}
              y2={roomLPx}
              stroke="#475569"
              strokeWidth={1}
            />
            <line x1={-27} y1={0} x2={-17} y2={0} stroke="#475569" strokeWidth={1} />
            <line
              x1={-27}
              y1={roomLPx}
              x2={-17}
              y2={roomLPx}
              stroke="#475569"
              strokeWidth={1}
            />
            <g transform={`translate(-22, ${roomLPx / 2}) rotate(-90)`}>
              <rect x={-34} y={-9} width={68} height={18} rx={4} fill="#020617" />
              <text x={0} y={4} textAnchor="middle" fill="#cbd5e1">
                {room.lengthCm} cm
              </text>
            </g>
          </g>

          {/* Paredes de la habitación (alto contraste) */}
          <rect
            x={0}
            y={0}
            width={roomWPx}
            height={roomLPx}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={3.5}
          />

          {/* Abertura de la puerta sobre la pared + arco de barrido */}
          <g pointerEvents="none">
            <g transform={`scale(${pxPerCm})`}>
              {/* Borrar línea de pared en el vano de la puerta */}
              <line
                x1={doorGeom.hingeX}
                y1={doorGeom.hingeY}
                x2={doorGeom.closedX}
                y2={doorGeom.closedY}
                stroke="#0f172a"
                strokeWidth={5 / pxPerCm}
              />

              {/* Sector del arco de apertura */}
              <path
                d={doorGeom.sectorPath}
                fill={
                  doorBlocked
                    ? 'rgba(244, 63, 94, 0.16)'
                    : 'rgba(251, 191, 36, 0.10)'
                }
              />
              <path
                d={doorGeom.arcPath}
                fill="none"
                stroke={doorBlocked ? '#f43f5e' : '#fbbf24'}
                strokeWidth={1.5 / pxPerCm}
                strokeDasharray={`${5 / pxPerCm} ${4 / pxPerCm}`}
              />

              {/* Hoja de la puerta abierta */}
              <line
                x1={doorGeom.hingeX}
                y1={doorGeom.hingeY}
                x2={doorGeom.openX}
                y2={doorGeom.openY}
                stroke={doorBlocked ? '#f43f5e' : '#fbbf24'}
                strokeWidth={3.5 / pxPerCm}
                strokeLinecap="round"
              />

              {/* Bisagra */}
              <circle
                cx={doorGeom.hingeX}
                cy={doorGeom.hingeY}
                r={3 / pxPerCm}
                fill="#fbbf24"
              />
            </g>
          </g>

          {/* Muebles ubicados en el plano */}
          {placedItems.map((item) => (
            <FurnitureNode
              key={item.id}
              item={item}
              pxPerCm={pxPerCm}
              isSelected={item.id === selectedItemId}
              isColliding={collidingItemIds.has(item.id)}
              isHovered={item.id === hoveredId}
              onPointerDown={handleItemPointerDown}
              onPointerEnter={setHoveredId}
              onPointerLeave={() => setHoveredId(null)}
            />
          ))}
        </g>
      </svg>

      {/* Barra flotante de acciones rápidas para el mueble seleccionado */}
      {selectedItem && floatingToolbarPos && (
        <div
          style={{
            left: floatingToolbarPos.left,
            top: floatingToolbarPos.top,
            transform: 'translateX(-50%)',
          }}
          className="absolute z-20 flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/95 px-2 py-1 shadow-xl backdrop-blur"
        >
          <span className="px-1.5 text-[11px] font-medium text-slate-200">
            {selectedItem.name}
          </span>
          <div className="h-3.5 w-px bg-slate-700" />
          <button
            type="button"
            onClick={() => onRotateItem(selectedItem.id)}
            title="Rotar 90° (R)"
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-slate-800"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>90°</span>
          </button>
          <button
            type="button"
            onClick={() => onRemoveItem(selectedItem.id)}
            title="Quitar del plano (Supr)"
            className="rounded-lg p-1 text-rose-400 transition hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Ayuda rápida en esquina inferior */}
      <div className="pointer-events-none absolute bottom-3 right-3 rounded-lg border border-slate-800/90 bg-slate-900/80 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur">
        Arrastra para mover · <kbd className="rounded bg-slate-800 px-1 text-slate-200">R</kbd> rotar 90° · <kbd className="rounded bg-slate-800 px-1 text-slate-200">Supr</kbd> quitar
      </div>
    </main>
  );
}
