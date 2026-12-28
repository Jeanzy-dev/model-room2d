import type { DoorConfig, FurnitureItem, RoomConfig } from '../types/planner';

export interface EffectiveSize {
  widthCm: number;
  lengthCm: number;
}

export function getEffectiveSize(item: Pick<FurnitureItem, 'widthCm' | 'lengthCm' | 'rotation'>): EffectiveSize {
  if (item.rotation === 90 || item.rotation === 270) {
    return { widthCm: item.lengthCm, lengthCm: item.widthCm };
  }
  return { widthCm: item.widthCm, lengthCm: item.lengthCm };
}

export function snapValue(value: number, gridSizeCm: number): number {
  if (gridSizeCm <= 0) {
    return Math.round(value);
  }
  return Math.round(value / gridSizeCm) * gridSizeCm;
}

export function clampItemToRoom(item: FurnitureItem, room: RoomConfig): FurnitureItem {
  const { widthCm, lengthCm } = getEffectiveSize(item);
  const maxX = Math.max(0, room.widthCm - widthCm);
  const maxY = Math.max(0, room.lengthCm - lengthCm);
  const xCm = Math.min(Math.max(0, item.xCm), maxX);
  const yCm = Math.min(Math.max(0, item.yCm), maxY);

  if (xCm === item.xCm && yCm === item.yCm) {
    return item;
  }
  return { ...item, xCm, yCm };
}

export function getWallLengthCm(wall: DoorConfig['wall'], room: RoomConfig): number {
  return wall === 'top' || wall === 'bottom' ? room.widthCm : room.lengthCm;
}

export function clampDoorToRoom(door: DoorConfig, room: RoomConfig): DoorConfig {
  const wallLen = getWallLengthCm(door.wall, room);
  const widthCm = Math.min(Math.max(40, door.widthCm), Math.max(40, wallLen));
  const maxOffset = Math.max(0, wallLen - widthCm);
  const offsetCm = Math.min(Math.max(0, door.offsetCm), maxOffset);
  return { ...door, widthCm, offsetCm };
}

export interface DoorGeometry {
  hingeX: number;
  hingeY: number;
  closedX: number;
  closedY: number;
  openX: number;
  openY: number;
  sweepFlag: 0 | 1;
  arcPath: string;
  sectorPath: string;
  boxMinX: number;
  boxMinY: number;
  boxMaxX: number;
  boxMaxY: number;
}

export function getDoorGeometry(door: DoorConfig, room: RoomConfig): DoorGeometry {
  const w = door.widthCm;
  const off = door.offsetCm;
  const inward = door.swing === 'inward';

  let hingeX = 0;
  let hingeY = 0;
  let closedX = 0;
  let closedY = 0;
  let openX = 0;
  let openY = 0;
  let sweepFlag: 0 | 1 = 1;

  switch (door.wall) {
    case 'top': {
      hingeX = off;
      hingeY = 0;
      closedX = off + w;
      closedY = 0;
      openX = off;
      openY = inward ? w : -w;
      sweepFlag = inward ? 1 : 0;
      break;
    }
    case 'bottom': {
      hingeX = off;
      hingeY = room.lengthCm;
      closedX = off + w;
      closedY = room.lengthCm;
      openX = off;
      openY = inward ? room.lengthCm - w : room.lengthCm + w;
      sweepFlag = inward ? 0 : 1;
      break;
    }
    case 'left': {
      hingeX = 0;
      hingeY = off;
      closedX = 0;
      closedY = off + w;
      openX = inward ? w : -w;
      openY = off;
      sweepFlag = inward ? 0 : 1;
      break;
    }
    case 'right': {
      hingeX = room.widthCm;
      hingeY = off;
      closedX = room.widthCm;
      closedY = off + w;
      openX = inward ? room.widthCm - w : room.widthCm + w;
      openY = off;
      sweepFlag = inward ? 1 : 0;
      break;
    }
  }

  const arcPath = `M ${closedX} ${closedY} A ${w} ${w} 0 0 ${sweepFlag} ${openX} ${openY}`;
  const sectorPath = `M ${hingeX} ${hingeY} L ${closedX} ${closedY} A ${w} ${w} 0 0 ${sweepFlag} ${openX} ${openY} Z`;

  return {
    hingeX,
    hingeY,
    closedX,
    closedY,
    openX,
    openY,
    sweepFlag,
    arcPath,
    sectorPath,
    boxMinX: Math.min(hingeX, closedX, openX),
    boxMinY: Math.min(hingeY, closedY, openY),
    boxMaxX: Math.max(hingeX, closedX, openX),
    boxMaxY: Math.max(hingeY, closedY, openY),
  };
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  al: number,
  bx: number,
  by: number,
  bw: number,
  bl: number,
): boolean {
  const eps = 0.25;
  return ax + aw - eps > bx && bx + bw - eps > ax && ay + al - eps > by && by + bl - eps > ay;
}

function rectIntersectsInwardDoor(
  rx: number,
  ry: number,
  rw: number,
  rl: number,
  door: DoorConfig,
  room: RoomConfig,
): boolean {
  if (door.swing !== 'inward') {
    return false;
  }

  const geom = getDoorGeometry(door, room);
  if (
    !rectsOverlap(
      rx,
      ry,
      rw,
      rl,
      geom.boxMinX,
      geom.boxMinY,
      geom.boxMaxX - geom.boxMinX,
      geom.boxMaxY - geom.boxMinY,
    )
  ) {
    return false;
  }

  const closestX = Math.max(rx, Math.min(geom.hingeX, rx + rw));
  const closestY = Math.max(ry, Math.min(geom.hingeY, ry + rl));
  const dx = closestX - geom.hingeX;
  const dy = closestY - geom.hingeY;

  return dx * dx + dy * dy < (door.widthCm - 0.5) * (door.widthCm - 0.5);
}

export interface CollisionReport {
  collidingItemIds: Set<string>;
  doorBlocked: boolean;
}

export function detectCollisions(items: FurnitureItem[], room: RoomConfig): CollisionReport {
  const placed = items.filter((item) => item.isPlaced);
  const collidingItemIds = new Set<string>();
  let doorBlocked = false;

  for (let i = 0; i < placed.length; i++) {
    const a = placed[i];
    const sizeA = getEffectiveSize(a);

    if (rectIntersectsInwardDoor(a.xCm, a.yCm, sizeA.widthCm, sizeA.lengthCm, room.door, room)) {
      collidingItemIds.add(a.id);
      doorBlocked = true;
    }

    for (let j = i + 1; j < placed.length; j++) {
      const b = placed[j];
      // Permitir superposición cuando alguno de los objetos tiene allowOverlap (ej. Torre de PC sobre Escritorio)
      if (a.allowOverlap || b.allowOverlap) {
        continue;
      }

      const sizeB = getEffectiveSize(b);
      if (rectsOverlap(a.xCm, a.yCm, sizeA.widthCm, sizeA.lengthCm, b.xCm, b.yCm, sizeB.widthCm, sizeB.lengthCm)) {
        collidingItemIds.add(a.id);
        collidingItemIds.add(b.id);
      }
    }
  }

  return { collidingItemIds, doorBlocked };
}
