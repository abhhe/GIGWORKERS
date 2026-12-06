const TOKEN_KEY = 'kaamsetu_token';
const DEFAULT_PROD_API = 'https://gigworkers-1.onrender.com';
const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || (isLocalHost ? '' : DEFAULT_PROD_API)
).replace(/\/$/, '');

export class ApiError extends Error {
  public readonly status: number;
  public readonly details?: Record<string, string[]>;

  constructor(status: number, message: string, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || 'Request failed', data?.details);
  }

  return data as T;
}

const getCache = new Map<string, { expiresAt: number; data: unknown }>();

export async function cachedApiGet<T>(path: string, ttlMs = 15000): Promise<T> {
  const now = Date.now();
  const cached = getCache.get(path);
  if (cached && cached.expiresAt > now) {
    return cached.data as T;
  }
  const data = await apiRequest<T>(path);
  getCache.set(path, { expiresAt: now + ttlMs, data });
  return data;
}

export function clearApiCache(prefix?: string): void {
  if (!prefix) {
    getCache.clear();
    return;
  }
  for (const key of getCache.keys()) {
    if (key.startsWith(prefix)) getCache.delete(key);
  }
}
