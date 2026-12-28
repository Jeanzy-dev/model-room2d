export type Wall = 'top' | 'bottom' | 'left' | 'right';

export type DoorSwing = 'inward' | 'outward';

export type Rotation = 0 | 90 | 180 | 270;

export type Unit = 'cm' | 'm';

export type FurnitureKind =
  | 'desk'
  | 'pc-tower'
  | 'bed'
  | 'cabinet'
  | 'nightstand'
  | 'closet'
  | 'shoe-rack'
  | 'custom';

export interface DoorConfig {
  wall: Wall;
  offsetCm: number;
  widthCm: number;
  swing: DoorSwing;
}

export interface RoomConfig {
  widthCm: number;
  lengthCm: number;
  gridSizeCm: number;
  door: DoorConfig;
}

export interface FurnitureItem {
  id: string;
  name: string;
  kind: FurnitureKind;
  widthCm: number;
  lengthCm: number;
  xCm: number;
  yCm: number;
  rotation: Rotation;
  color: string;
  isPlaced: boolean;
  allowOverlap: boolean;
}
