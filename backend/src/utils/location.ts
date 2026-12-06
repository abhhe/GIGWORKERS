/**
 * Location & OpenStreetMap Nominatim utilities.
 * Haversine distance & Nominatim caching/throttling pattern adapted from
 * RozgaarSetu (MIT License, Copyright (c) 2024 RozgaarSetu Contributors).
 */

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface GeocodeResult {
  displayName: string;
  lat: number;
  lng: number;
  city?: string;
  district?: string;
  state?: string;
  area?: string;
}

const EARTH_RADIUS_KM = 6371;
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const MIN_NOMINATIM_INTERVAL_MS = 1000;

const searchCache = new Map<string, { expiresAt: number; data: GeocodeResult[] }>();
const reverseCache = new Map<string, { expiresAt: number; data: GeocodeResult | null }>();
let lastNominatimCallAt = 0;

export function distanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return Number((2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(1));
}

async function throttleNominatim() {
  const now = Date.now();
  const wait = lastNominatimCallAt + MIN_NOMINATIM_INTERVAL_MS - now;
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  lastNominatimCallAt = Date.now();
}

function setBoundedCache<T>(cache: Map<string, T>, key: string, value: T) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, value);
}

interface NominatimItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state_district?: string;
    county?: string;
    state?: string;
    suburb?: string;
    neighbourhood?: string;
  };
}

function mapNominatimItem(item: NominatimItem): GeocodeResult | null {
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const addr = item.address ?? {};
  return {
    displayName: item.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    lat,
    lng,
    city: addr.city || addr.town || addr.village || undefined,
    district: addr.state_district || addr.county || undefined,
    state: addr.state || undefined,
    area: addr.suburb || addr.neighbourhood || undefined,
  };
}

export async function geocodeAddress(query: string): Promise<GeocodeResult[]> {
  const key = query.trim().toLowerCase();
  if (key.length < 3) return [];

  const cached = searchCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  await throttleNominatim();
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(
    query
  )}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'KAAM-SETU/1.0 (local-workforce-platform)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const raw = (await res.json()) as NominatimItem[];
    const mapped = raw.map(mapNominatimItem).filter((x): x is GeocodeResult => x !== null);
    setBoundedCache(searchCache, key, { expiresAt: Date.now() + CACHE_TTL_MS, data: mapped });
    return mapped;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function reverseGeocodeCoords(lat: number, lng: number): Promise<GeocodeResult | null> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = reverseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  await throttleNominatim();
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(
    String(lat)
  )}&lon=${encodeURIComponent(String(lng))}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'KAAM-SETU/1.0 (local-workforce-platform)',
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    const raw = (await res.json()) as NominatimItem;
    const mapped = mapNominatimItem(raw);
    setBoundedCache(reverseCache, key, { expiresAt: Date.now() + CACHE_TTL_MS, data: mapped });
    return mapped;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
