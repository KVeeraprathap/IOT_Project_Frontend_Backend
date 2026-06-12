import { ElementType } from 'react';

export type SystemItem = {
  id: string;
  displayId: string;
  name: string;
  icon: ElementType;
  colorClass: string;
  widgets?: string[];
  instantValue?: boolean;
  cumulativeValue?: boolean;
  unit?: string;
  minThreshold?: string | number;
  maxThreshold?: string | number;
};

export type EquipmentItem = {
  id: string;
  displayId: string;
  systemId: string;
  name: string;
  icon: ElementType;
  colorClass: string;
  widgets?: string[];
  instantValue?: boolean;
  cumulativeValue?: boolean;
  unit?: string;
  minThreshold?: string | number;
  maxThreshold?: string | number;
};

export type SensorItem = {
  id: string;
  displayId: string;
  equipmentId: string;
  name: string;
  unit: string;
  type: string;
  widgets: string[];
  icon: ElementType;
  colorClass: string;
  instantValue?: boolean;
  cumulativeValue?: boolean;
  minThreshold?: string | number;
  maxThreshold?: string | number;
};
