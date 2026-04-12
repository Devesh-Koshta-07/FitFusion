import axios from 'axios';

const DEFAULT_PROD_API = 'https://fitfusion-4wph.onrender.com/api/v1';

function ensureApiV1(base: string): string {
  const b = (base || '').trim().replace(/\/$/, '');
  if (!b) return b;

  // If it already ends with /api or /api/v1, normalize to /api/v1
  if (/\/api(\/v1)?$/.test(b)) {
    return b.endsWith('/api/v1') ? b : b.replace(/\/api$/, '/api/v1');
  }

  // If it contains an /api/ segment already, assume it's fine
  if (b.includes('/api/')) return b;

  // Otherwise append the v1 API prefix
  return b + '/api/v1';
}

const rawBase = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? DEFAULT_PROD_API : 'http://localhost:5000/api/v1');
const API_BASE_URL = ensureApiV1(rawBase);

function normalizeApiRequestUrl(url?: string): string | undefined {
  if (!url) return url;

  // Leave absolute third-party URLs untouched.
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  const [rawPath, rawQuery] = url.split('?');
  let path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

  // Requests sent through this client already target `/api/v1`, so strip any
  // duplicated API prefix that may have been included by callers.
  path = path.replace(/^\/api(?:\/v1)?(?=\/)/, '');

  // Normalize shorthand storefront paths.
  if (path === '/products' || path.startsWith('/products/')) {
    path = `/shop${path}`;
  } else if (path === '/orders' || path.startsWith('/orders/')) {
    path = `/shop${path}`;
  }

  // Normalize legacy thread/community aliases to the current community routes.
  if (path === '/threads' || path.startsWith('/threads/')) {
    path = path.replace(/^\/threads/, '/community');
  } else if (path === '/community/threads' || path.startsWith('/community/threads/')) {
    path = path.replace(/^\/community\/threads/, '/community');
  }

  // Normalize older profile alias to the mounted `/me` route.
  if (path === '/profile' || path.startsWith('/profile/')) {
    path = path.replace(/^\/profile/, '/me');
  }

  return rawQuery ? `${path}?${rawQuery}` : path;
}

// Helpful runtime debug: shows which base the built app is using in Prod/Preview
try {
  // eslint-disable-next-line no-console
  console.info('FiTusion API_BASE_URL:', API_BASE_URL);
} catch (e) {
  // ignore
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

// Attach token to every request
api.interceptors.request.use((config) => {
  config.url = normalizeApiRequestUrl(config.url);

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Auto-refresh on 401
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token!);
  });
  failedQueue = [];
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Fallback for older backends that still use `/community` (no `/threads` namespace).
    // If a request to `/community/threads` returns 404, retry the same request
    // with `/community` once. This avoids showing a "missing routes" UI when
    // the deployed API hasn't been updated yet.
    try {
      if (error.response?.status === 404 && originalRequest && !(originalRequest as any)._threadFallback) {
        const reqUrl = originalRequest.url || '';
        if (typeof reqUrl === 'string' && reqUrl.includes('/community/threads')) {
          (originalRequest as any)._threadFallback = true;
          originalRequest.url = reqUrl.replace('/community/threads', '/community');
          return api(originalRequest);
        }
      }
    } catch (fallbackErr) {
      // ignore and continue to other handlers
    }

    if (error.response?.status === 401 && originalRequest && !(originalRequest as any)._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(api(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await refreshClient.post('/auth/refresh');
        setAccessToken(data.accessToken);
        processQueue(null, data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        setAccessToken(null);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export { API_BASE_URL };
export default api;
