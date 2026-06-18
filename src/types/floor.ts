export interface SensorInfo {
  id: number;
  type: 'temp' | 'humidity' | 'fire';
  x: number;
  y: number;
}

export interface WallInfo {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface RoomSpace {
  id: string;
  name: string;
  type: string;
  subclass?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fillColor: string;
  strokeColor: string;
  area: number;
  capacity: number;
  height: number;
  department: string;
  energyCategory: 'low' | 'medium' | 'high';
  criticalZone: boolean;
  doorPosition: 'left' | 'right' | 'top' | 'bottom';
  isCorridor?: boolean;
}

export interface FloorPlan {
  completed: boolean;
  sensors: SensorInfo[];
  walls: WallInfo[];
  rooms?: RoomSpace[];
  file?: string | null;
}

export interface BuildingInfo {
  name: string;
  floors: number;
  file: string | null;
  showFloorList?: boolean;
  floorPlans?: { [floorName: string]: FloorPlan };
  alertFloors?: number[];
  groundFloors?: number;
  basementFloors?: number;
  address?: string;
  lat?: string;
  lng?: string;
}
