import type { Context } from 'hono';

const truncate = (str: string | undefined, n = 1000) => {
  if (!str) return '';
  return str.length > n ? str.slice(0, n) + '...<truncated>' : str;
};

const headersToObject = (h: any) => {
  try {
    if (!h) return {};
    // If it's a Headers instance
    if (typeof h.entries === 'function') return Object.fromEntries(h.entries());
    // If it's already a plain object
    if (typeof h === 'object') return h;
  } catch (e) {
    // fall through
  }
  return {};
};

export const requestLogger = () => {
  return async (c: Context, next: () => Promise<void>) => {
    const start = Date.now();
    const { method } = c.req;
    const url = new URL(c.req.url);

    // Avoid reading request body here — reading the body in middleware
    // can make it unusable for downstream handlers. Log headers only.
    console.log(JSON.stringify({
      type: 'request',
      method,
      path: url.pathname + url.search,
      headers: headersToObject(c.req.headers),
      bodyLogged: false,
      at: new Date().toISOString()
    }));

    await next();

    const duration = Date.now() - start;
    const res = c.res;
    const resStatus = res ? (res.status ?? 200) : 0;

    // Avoid reading response body here for the same reason as request body.
    console.log(JSON.stringify({
      type: 'response',
      method,
      path: url.pathname + url.search,
      status: resStatus,
      durationMs: duration,
      headers: headersToObject(res?.headers),
      bodyLogged: false,
      at: new Date().toISOString()
    }));
  };
};

export default requestLogger;
