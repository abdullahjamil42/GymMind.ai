/**
 * Short-lived cache for the app's own GET /api calls, so moving between pages shows data at once
 * instead of a spinner and a round trip. Any write (POST, PUT, PATCH, DELETE) to the same path
 * clears that path, so a list is never stale after you change it.
 */
const TTL_MS = 30_000;
const entries = new Map<string, { at: number; body: string; status: number; headers: [string, string][] }>();
let installed = false;

const pathOf = (url: string) => url.split('?')[0];

export function installFetchCache() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  const original = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname + input.search : input.url;
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const isApi = url.startsWith('/api/') && !url.startsWith('/api/auth/');

    if (!isApi) return original(input, init);

    if (method !== 'GET') {
      const base = pathOf(url);
      entries.forEach((_, key) => {
        if (pathOf(key) === base || key.startsWith(base.split('/').slice(0, 3).join('/'))) entries.delete(key);
      });
      return original(input, init);
    }

    const hit = entries.get(url);
    if (hit && Date.now() - hit.at < TTL_MS) {
      return new Response(hit.body, { status: hit.status, headers: hit.headers });
    }

    const res = await original(input, init);
    if (res.ok) {
      const body = await res.clone().text();
      entries.set(url, { at: Date.now(), body, status: res.status, headers: Array.from(res.headers.entries()) });
    }
    return res;
  };
}

/** Forget everything, for example on sign-out */
export function clearFetchCache() {
  entries.clear();
}
