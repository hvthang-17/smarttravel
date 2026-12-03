import { CatalogConflictError } from './catalogConflict';
import type { ApiResponse, Destination } from '../types/destination';

import { API_BASE_URL, apiFetch } from './session';

export interface FetchDestinationsOptions {
  category?: string;
  status?: string;
  search?: string;
  sort?: string;
  page?: number;
  size?: number;
}

export interface DestinationPage { items: Destination[]; total: number; hasNext: boolean }
export interface DestinationCatalogStats { total: number; active: number; inactive: number; averageRating: number | null }

export async function fetchDestinations(options?: FetchDestinationsOptions): Promise<DestinationPage> {
  const params = new URLSearchParams();
  if (options?.category && options.category !== 'Tất cả') {
    params.append('category', options.category);
  }
  if (options?.status && options.status !== 'ALL') {
    params.append('status', options.status);
  } else {
    // Default to 'ALL' for admin view to see both ACTIVE and INACTIVE
    params.append('status', 'ALL');
  }
  if (options?.search && options.search.trim()) {
    params.append('search', options.search.trim());
  }

  params.set('page', String(options?.page ?? 0));
  params.set('size', String(options?.size ?? 8));
  params.set('sort', options?.sort ?? 'DEFAULT');
  const response = await apiFetch(`${API_BASE_URL}/destinations/page?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch destinations: ${response.statusText}`);
  }
  const json: ApiResponse<DestinationPage> = await response.json();
  if (!json.success || !json.data) throw new Error(json.message || 'Không tải được danh sách địa điểm');
  return json.data;
}

export async function fetchDestinationStats(): Promise<DestinationCatalogStats> {
  const response = await apiFetch(`${API_BASE_URL}/destinations/stats`);
  const json: ApiResponse<DestinationCatalogStats> = await response.json();
  if (!response.ok || !json.success || !json.data) {
    throw new Error(json.message || 'Không tải được thống kê địa điểm');
  }
  return json.data;
}

export async function fetchDestinationById(id: number): Promise<Destination> {
  const response = await apiFetch(`${API_BASE_URL}/destinations/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch destination: ${response.statusText}`);
  }
  const json: ApiResponse<Destination> = await response.json();
  return json.data;
}

export async function createDestination(destination: Omit<Destination, 'id'>): Promise<Destination> {
  const response = await apiFetch(`${API_BASE_URL}/destinations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(destination),
  });
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    const msg = json?.message || response.statusText;
    throw new Error(`Failed to create destination: ${msg}`);
  }
  const json: ApiResponse<Destination> = await response.json();
  return json.data;
}

export async function updateDestination(id: number, destination: Pick<Destination, 'name' | 'latitude' | 'longitude'> & Partial<Omit<Destination, 'id'>>): Promise<Destination> {
  const response = await apiFetch(`${API_BASE_URL}/destinations/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(destination),
  });
  if (response.status === 409) throw new CatalogConflictError();
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    const msg = json?.message || response.statusText;
    throw new Error(`Failed to update destination: ${msg}`);
  }
  const json: ApiResponse<Destination> = await response.json();
  return json.data;
}

export async function updateDestinationStatus(id: number, status: Destination['status']): Promise<Destination> {
  const response = await apiFetch(`${API_BASE_URL}/destinations/${id}/status`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }),
  });
  const json = await response.json();
  if (!response.ok) throw new Error(json.message || 'Không thể đổi trạng thái địa điểm');
  return json.data;
}

export async function deleteDestination(id: number): Promise<void> {
  const response = await apiFetch(`${API_BASE_URL}/destinations/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const json = await response.json().catch(() => null);
    const msg = json?.message || response.statusText;
    throw new Error(`Failed to delete destination: ${msg}`);
  }
}

export async function uploadDestinationImage(file: File): Promise<{ url: string; filename: string }> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiFetch(`${API_BASE_URL}/destinations/upload-image`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    const msg = json?.message || response.statusText;
    throw new Error(`Lỗi tải ảnh lên: ${msg}`);
  }

  const json: ApiResponse<{ url: string; filename: string }> = await response.json();
  return json.data;
}

export async function uploadDestinationMultipleImages(files: File[]): Promise<string[]> {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));

  const response = await apiFetch(`${API_BASE_URL}/destinations/upload-images`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const json = await response.json().catch(() => null);
    const msg = json?.message || response.statusText;
    throw new Error(`Lỗi tải nhiều ảnh: ${msg}`);
  }

  const json: ApiResponse<string[]> = await response.json();
  return json.data || [];
}
