import type { FurnitureItem } from '../types/planner';
import { getEffectiveSize } from '../utils/geometry';

interface FurnitureNodeProps {
  item: FurnitureItem;
  pxPerCm: number;
  isSelected: boolean;
  isColliding: boolean;
  isHovered: boolean;
  onPointerDown: (e: React.PointerEvent<SVGGElement>, item: FurnitureItem) => void;
  onPointerEnter: (id: string) => void;
  onPointerLeave: () => void;
}

export function FurnitureNode({
  item,
  pxPerCm,
  isSelected,
  isColliding,
  isHovered,
  onPointerDown,
  onPointerEnter,
  onPointerLeave,
}: FurnitureNodeProps) {
  const eff = getEffectiveSize(item);
  const xPx = item.xCm * pxPerCm;
  const yPx = item.yCm * pxPerCm;
  const wPx = item.widthCm * pxPerCm;
  const lPx = item.lengthCm * pxPerCm;
  const effWPx = eff.widthCm * pxPerCm;
  const effLPx = eff.lengthCm * pxPerCm;

  let innerTransform = '';
  if (item.rotation === 90) {
    innerTransform = `translate(${lPx}, 0) rotate(90)`;
  } else if (item.rotation === 180) {
    innerTransform = `translate(${wPx}, ${lPx}) rotate(180)`;
  } else if (item.rotation === 270) {
    innerTransform = `translate(0, ${wPx}) rotate(270)`;
  }

  const strokeColor = isColliding
    ? '#f43f5e'
    : isSelected
      ? '#38bdf8'
      : item.color;

  const strokeWidth = isColliding || isSelected ? 2.5 : 1.5;
  const isCompact = effWPx < 72 || effLPx < 42;
  const showTooltip = isCompact && (isHovered || isSelected);

  return (
    <g
      transform={`translate(${xPx}, ${yPx})`}
      onPointerDown={(e) => onPointerDown(e, item)}
      onPointerEnter={() => onPointerEnter(item.id)}
      onPointerLeave={onPointerLeave}
      style={{ cursor: 'grab' }}
    >
      {/* Selección / Alerta de colisión */}
      {isSelected && (
        <rect
          x={-4}
          y={-4}
          width={effWPx + 8}
          height={effLPx + 8}
          rx={6}
          fill="none"
          stroke={isColliding ? '#f43f5e' : '#38bdf8'}
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}

      {/* Cuerpo rotado del mueble */}
      <g transform={innerTransform}>
        <rect
          x={0}
          y={0}
          width={wPx}
          height={lPx}
          rx={4}
          fill={isColliding ? 'rgba(244, 63, 94, 0.24)' : `${item.color}30`}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
        />

        {/* Detalles arquitectónicos según el tipo de mueble */}
        {item.kind === 'desk' && (
          <>
            {/* Borde frontal diferenciado (donde se sienta el usuario) */}
            <line
              x1={4}
              y1={lPx - 3}
              x2={wPx - 4}
              y2={lPx - 3}
              stroke={item.color}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <path
              d={`M ${wPx * 0.35} ${lPx} Q ${wPx * 0.5} ${lPx - 10} ${wPx * 0.65} ${lPx}`}
              fill="none"
              stroke={item.color}
              strokeWidth={1.2}
              strokeOpacity={0.75}
            />
          </>
        )}

        {item.kind === 'pc-tower' && (
          <>
            <rect
              x={3}
              y={3}
              width={Math.max(4, wPx - 6)}
              height={Math.max(4, lPx - 6)}
              rx={2}
              fill="none"
              stroke={item.color}
              strokeWidth={1}
              strokeOpacity={0.6}
            />
            <circle
              cx={wPx / 2}
              cy={Math.min(10, lPx * 0.25)}
              r={2}
              fill={item.color}
            />
          </>
        )}

        {item.kind === 'bed' && (
          <>
            {/* Cabecera */}
            <rect
              x={2}
              y={2}
              width={Math.max(8, wPx - 4)}
              height={Math.max(5, Math.min(10, lPx * 0.08))}
              rx={2}
              fill={item.color}
              fillOpacity={0.75}
            />
            {/* Almohadas */}
            {wPx > 32 && lPx > 40 && (
              <>
                <rect
                  x={wPx * 0.1}
                  y={Math.min(14, lPx * 0.11)}
                  width={wPx * 0.35}
                  height={Math.min(20, lPx * 0.16)}
                  rx={3}
                  fill={item.color}
                  fillOpacity={0.35}
                  stroke={item.color}
                  strokeWidth={1}
                />
                <rect
                  x={wPx * 0.55}
                  y={Math.min(14, lPx * 0.11)}
                  width={wPx * 0.35}
                  height={Math.min(20, lPx * 0.16)}
                  rx={3}
                  fill={item.color}
                  fillOpacity={0.35}
                  stroke={item.color}
                  strokeWidth={1}
                />
              </>
            )}
          </>
        )}

        {item.kind === 'nightstand' && (
          <line
            x1={wPx * 0.25}
            y1={lPx - 4}
            x2={wPx * 0.75}
            y2={lPx - 4}
            stroke={item.color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}

        {item.kind === 'closet' && (
          <>
            {/* Borde frontal marcado para señalar hacia dónde abren las puertas */}
            <line
              x1={3}
              y1={lPx - 3}
              x2={wPx - 3}
              y2={lPx - 3}
              stroke={item.color}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <line
              x1={wPx / 2}
              y1={4}
              x2={wPx / 2}
              y2={lPx - 5}
              stroke={item.color}
              strokeWidth={1}
              strokeDasharray="3 3"
              strokeOpacity={0.65}
            />
          </>
        )}

        {item.kind === 'shoe-rack' && (
          <>
            {[0.25, 0.5, 0.75].map((ratio) => (
              <line
                key={ratio}
                x1={4}
                y1={lPx * ratio}
                x2={wPx - 4}
                y2={lPx * ratio}
                stroke={item.color}
                strokeWidth={1}
                strokeOpacity={0.55}
              />
            ))}
          </>
        )}
      </g>

      {/* Etiqueta dinámica (siempre legible sin rotar) */}
      {!isCompact ? (
        <g pointerEvents="none">
          <text
            x={effWPx / 2}
            y={effLPx / 2 - 4}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#f8fafc"
            fontSize={Math.max(10, Math.min(12, effWPx / 9))}
            fontWeight={600}
          >
            {item.name}
          </text>
          <text
            x={effWPx / 2}
            y={effLPx / 2 + 11}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#cbd5e1"
            fontSize={9.5}
            fontFamily="monospace"
          >
            {item.widthCm} × {item.lengthCm} cm
          </text>
        </g>
      ) : (
        <text
          x={effWPx / 2}
          y={effLPx / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#f8fafc"
          fontSize={9}
          fontWeight={700}
          pointerEvents="none"
        >
          {item.kind === 'pc-tower' ? 'PC' : item.name.slice(0, 4)}
        </text>
      )}

      {/* Tooltip para piezas compactas (ej. Torre de PC) */}
      {showTooltip && (
        <g transform={`translate(${effWPx / 2}, -10)`} pointerEvents="none">
          <rect
            x={-68}
            y={-28}
            width={136}
            height={24}
            rx={5}
            fill="#0f172a"
            stroke="#38bdf8"
            strokeWidth={1}
          />
          <text
            x={0}
            y={-15.5}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#f8fafc"
            fontSize={10}
            fontWeight={500}
          >
            {item.name} ({item.widthCm}×{item.lengthCm})
          </text>
        </g>
      )}
    </g>
  );
}
