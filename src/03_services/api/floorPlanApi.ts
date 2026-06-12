import { apiClient } from './apiClient';

export interface FloorPlanMeta {
  floor_uid: string;
  has_plan: boolean;
  filename?: string;
  content_type?: string;
  size_bytes?: number;
  uploaded_at?: string;
}

// Upload Floor Plan file (dxf, png, jpg, svg, etc.)
export async function uploadFloorPlan(floorUid: string, file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post<{
    floor_uid: string;
    filename: string;
    content_type: string;
    size_bytes: number;
  }>(`/api/floors/${floorUid}/plan`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  return response.data;
}

// Get Floor Plan file URL (returns download stream path)
export function getFloorPlanDownloadUrl(floorUid: string): string {
  // Returns raw endpoint url that can be set as img src or fetched
  return `${apiClient.defaults.baseURL}/api/floors/${floorUid}/plan`;
}

// Get Floor Plan metadata check
export async function getFloorPlanMeta(floorUid: string) {
  const response = await apiClient.get<FloorPlanMeta>(`/api/floors/${floorUid}/plan/meta`);
  return response.data;
}
