import { apiClient } from './apiClient';

export interface PlacementIn {
  floor_uid: string;
  x: number;
  y: number;
}

export interface FloorSensorOut {
  uid: string;
  name: string;
  meter_type: string;
  unit: string | null;
  x: number | null;
  y: number | null;
  placed: boolean;
}

export interface ScopeConsumptionSeries {
  ts: string;
  consumption: number;
  min: number;
  max: number;
  cumulative_end: number;
  anomaly: boolean;
  gap: boolean;
}

export interface ScopeSummaryItem {
  meter_type: string;
  total_or_avg: number;
  agg: string;
  unit: string;
  sensor_count: number;
}

export interface ScopeLiveItem {
  sensor_uid: string;
  meter_type: string;
  value: number;
  unit: string;
  ts: string;
  x: number | null;
  y: number | null;
}

// Set Sensor Placement (2D Coordinates)
export async function setSensorPlacement(uid: string, data: PlacementIn) {
  const response = await apiClient.put<PlacementIn>(`/api/sensors/${uid}/placement`, data);
  return response.data;
}

// Get All Sensors Under a Floor (with x, y placement)
export async function getFloorSensors(floorUid: string) {
  const response = await apiClient.get<{ floor: string; count: number; sensors: FloorSensorOut[] }>(
    `/api/spatial/floors/${floorUid}/sensors`
  );
  return response.data;
}

// Get Sensor Latest telemetric value
export async function getSensorLatest(uid: string) {
  const response = await apiClient.get<{ cumulative: number; params: any; ts: string; anomaly: boolean }>(
    `/api/sensors/${uid}/latest`
  );
  return response.data;
}

// Get Scope consumption time-series data
export async function getScopeConsumption(
  nodeUid: string,
  grain: 'hour' | 'day' | 'month' | 'year' = 'hour',
  from?: string | null,
  to?: string | null,
  compare?: 'prev' | null
) {
  const response = await apiClient.get<{ series: ScopeConsumptionSeries[] }>(
    `/api/scopes/${nodeUid}/consumption`,
    {
      params: { grain, from, to, compare },
    }
  );
  return response.data;
}

// Get Scope aggregate summary
export async function getScopeSummary(nodeUid: string, grain: 'hour' | 'day' | 'month' | 'year' = 'year') {
  const response = await apiClient.get<ScopeSummaryItem[]>(`/api/scopes/${nodeUid}/summary`, {
    params: { grain },
  });
  return response.data;
}

// Get Scope live active values
export async function getScopeLive(nodeUid: string, meterType?: string | null) {
  const response = await apiClient.get<ScopeLiveItem[]>(`/api/scopes/${nodeUid}/live`, {
    params: { meter_type: meterType },
  });
  return response.data;
}
