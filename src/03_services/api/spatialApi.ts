import { apiClient } from './apiClient';

export interface SpatialNodeIn {
  uid: string;
  name: string;
  code: string;
  parent_uid?: string | null;
}

export interface SpatialRootNode {
  uid: string;
  name: string;
  level: string;
  child_count: number;
}

export interface SpatialChildNode {
  uid: string;
  name: string;
  level: string;
  child_count: number;
}

// Create Client (Organization)
export async function createClient(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/spatial/clients', data);
  return response.data;
}

// Create Site
export async function createSite(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/spatial/sites', data);
  return response.data;
}

// Create Building
export async function createBuilding(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/spatial/buildings', data);
  return response.data;
}

// Create Floor
export async function createFloor(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/spatial/floors', data);
  return response.data;
}

// Create Space
export async function createSpace(data: SpatialNodeIn) {
  const response = await apiClient.post<SpatialNodeIn>('/api/spatial/spaces', data);
  return response.data;
}

// List Root Spatial Nodes
export async function getSpatialRoots() {
  const response = await apiClient.get<{ roots: SpatialRootNode[] }>('/api/spatial/roots');
  return response.data;
}

// Get Children of a Spatial Node
export async function getSpatialChildren(uid: string) {
  const response = await apiClient.get<{ parent: string; children: SpatialChildNode[] }>(
    `/api/spatial/nodes/${uid}/children`
  );
  return response.data;
}

// Get Buildings Under a Site
export async function getSiteBuildings(uid: string) {
  const response = await apiClient.get<{ buildings: { uid: string; name: string; code: string }[] }>(
    `/api/spatial/sites/${uid}/buildings`
  );
  return response.data;
}
