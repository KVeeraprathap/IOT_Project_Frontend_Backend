import { apiClient } from './apiClient';
import { SpatialNodeIn } from './spatialApi';

export interface EquipmentIn {
  uid: string;
  name: string;
  code: string;
  parent_uid?: string | null;
  equipment_type?: 'Boiler' | 'AHU' | 'Generator' | 'SolarInverter' | 'BMSPanel' | 'UPSInverter' | 'ElectricalPanel';
}

export interface SensorIn {
  uid: string;
  name: string;
  code: string;
  location_uid: string;
  asset_parent_uid?: string | null;
  machine_uid?: string | null;
  client_id?: number | null;
  sensor_id?: number | null;
  sensor_type?: string | null;
  meter_type?: string | null;
  unit?: string | null;
}

export interface AssetIntelligence {
  uid: string;
  kind: string;
  labels: string[];
  is_sensor: boolean;
  name: string;
  code: string;
  parent?: { uid: string; name: string; kind: string } | null;
  located_floors?: {
    uid: string;
    name: string;
    path: { level: string; name: string; uid: string }[];
  }[];
  sensors_under?: {
    count: number;
    items: { uid: string; sensor_type: string; meter_type: string; floor_uid: string }[];
  };
}

// Create System
export async function createSystem(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/asset/systems', data);
  return response.data;
}

// Create Subsystem
export async function createSubsystem(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/asset/subsystems', data);
  return response.data;
}

// Create Equipment
export async function createEquipment(data: EquipmentIn) {
  const response = await apiClient.post<EquipmentIn>('/api/asset/equipment', data);
  return response.data;
}

// Create Device
export async function createDevice(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/asset/devices', data);
  return response.data;
}

// Create Sensor
export async function createSensor(data: SensorIn) {
  const response = await apiClient.post<{ sensor: SensorIn; complete: boolean }>('/api/asset/sensors', data);
  return response.data;
}

// Get Sensors Under a System
export async function getSystemSensors(uid: string) {
  const response = await apiClient.get<{ scope: string; sensor_uids: string[]; count: number }>(
    `/api/asset/systems/${uid}/sensors`
  );
  return response.data;
}

// Get Asset Intelligence
export async function getAssetIntelligence(uid: string) {
  const response = await apiClient.get<AssetIntelligence>(`/api/assets/${uid}/intelligence`);
  return response.data;
}
