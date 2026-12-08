export interface GeocodeResult {
  latitude: string;
  longitude: string;
  osmId?: string;
  displayName?: string;
}

function coordinate(value: unknown, limit: number): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null;
}

function result(value: unknown): GeocodeResult | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const lat = coordinate(row.lat, 90);
  const lon = coordinate(row.lon, 180);
  if (lat === null || lon === null) return null;
  const type = row.osm_type;
  const id = row.osm_id;
  const validId = typeof id === 'number' ? Number.isSafeInteger(id) && id > 0
    : typeof id === 'string' && /^[1-9]\d{0,18}$/.test(id);
  return {
    latitude: lat.toFixed(6), longitude: lon.toFixed(6),
    osmId: typeof type === 'string' && ['node', 'way', 'relation'].includes(type) && validId ? `${type}/${id}` : undefined,
    displayName: typeof row.display_name === 'string' ? row.display_name.trim() || undefined : undefined,
  };
}

/**
 * Free geocoding using OpenStreetMap Nominatim API biased towards Da Nang.
 */
export async function geocodeAddressOsm(query: string, signal?: AbortSignal): Promise<GeocodeResult | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  let fullQuery = trimmed;
  if (!trimmed.toLowerCase().includes('đà nẵng') && !trimmed.toLowerCase().includes('da nang')) {
    fullQuery = `${trimmed}, Đà Nẵng, Việt Nam`;
  }

  const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    fullQuery
  )}&format=json&addressdetails=1&limit=1`;

  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  if (signal?.aborted) controller.abort();
  const timer = setTimeout(cancel, 20000);
  try {
    const response = await fetch(endpoint, {
      signal: controller.signal,
      headers: {
        'Accept-Language': 'vi,en',
      },
    });

    if (!response.ok) {
      throw new Error(`Lỗi kết nối OpenStreetMap (${response.status})`);
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data) || data.length === 0) {
      return null;
    }

    for (const row of data) {
      const parsed = result(row);
      if (parsed !== null) return parsed;
    }
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
