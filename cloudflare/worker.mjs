// HRPayroll on Cloudflare Workers: static frontend (Workers Static Assets) + the unchanged API handler.
// The single production database stays PostgreSQL, reached through Hyperdrive (see docs/ARCHITECTURE.md).
import api from '../03_BACKEND_API/api.mjs';
import { withRequestClient } from '../03_BACKEND_API/lib/db.mjs';

const STRING_SETTINGS = ['HRPAYROLL_JWT_SECRET', 'HRPAYROLL_SETUP_KEY', 'HRPAYROLL_ENVIRONMENT', 'HRPAYROLL_PROJECT_START',
  'HRPAYROLL_ALLOWED_ORIGIN', 'HRPAYROLL_DEVICE_MODE', 'HRPAYROLL_GPS_SITES', 'HRPAYROLL_TRUSTED_WIFI', 'HRPAYROLL_API_TIMING'];
const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(self)',
};

function applySettings(env) {
  for (const key of STRING_SETTINGS) if (typeof env[key] === 'string') process.env[key] = env[key];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      applySettings(env);
      const connection = env.HYPERDRIVE?.connectionString;
      if (!connection) return Response.json({ detail: 'Chưa cấu hình Hyperdrive (binding HYPERDRIVE)' }, { status: 503 });
      // Keep db.mjs's own checks satisfied (it reads the URL only to build its fallback client).
      process.env.SUPABASE_DATABASE_URL = connection;
      const response = await withRequestClient(connection, () => api(request));
      const headers = new Headers(response.headers);
      for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
      return new Response(response.body, { status: response.status, headers });
    }
    const asset = await env.ASSETS.fetch(request);
    const headers = new Headers(asset.headers);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v);
    return new Response(asset.body, { status: asset.status, headers });
  },
};
