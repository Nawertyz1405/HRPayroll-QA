# Deployment compatibility report – HRPayroll V26 RC8

## Scope

This pass changes deployment compatibility only. Local behavior, UI design, payroll formulas and business rules are retained. The supplied production URL could not be fetched from this session because outbound access to `hrpayroll-system.netlify.app` is blocked by the environment allowlist; therefore no claim of production success is made.

## Changes made

`netlify.toml` now explicitly sets Node 22, runs the frontend build from `04_FRONTEND_WEB`, adds both `/api` and `/api/*` redirects, keeps SPA fallback, disables npm audit/fund noise, and declares the SQL/document files that Functions may need as included files.

`03_BACKEND_API/api.mjs` now responds to CORS preflight requests and returns deployment-safe CORS headers for JSON responses. The API routing continues to accept both `/api/...` and `/.netlify/functions/api/...` paths. Error responses remain JSON instead of becoming opaque frontend failures.

An offline `06_CONG_CU/kiem_tra_deployment_compat.mjs` check validates the required deployment files, redirects, runtime and build command without touching production data.

## Why local and web differed

Local mode starts a single HTTP server and injects `SUPABASE_DATABASE_URL`, `HRPAYROLL_JWT_SECRET`, device mode and other settings directly into the process. Netlify uses a separate Function runtime, environment variables configured in Netlify, a redirect layer, cold starts, and Supabase pooler connections. A successful local run therefore does not prove that the web function has the required variables, schema migrations, route redirect, CORS response, or query performance.

The most important production checks are:

`GET https://hrpayroll-system.netlify.app/api/health` must return HTTP 200 with `schema_ready: true`.

Netlify variables must include `SUPABASE_DATABASE_URL`, `HRPAYROLL_JWT_SECRET` (at least 32 characters), `HRPAYROLL_SETUP_KEY` (at least 24 characters if bootstrap is required), and any device/GPS variables required by the deployed configuration. Secrets must be configured in Netlify, never in Vite variables or committed files.

The Supabase database must have all required migrations listed by `databaseHealth()`, including period adjustments, locked-backfill modules, regular payroll index and production-team migration.

## Validation performed

PASS: deployment compatibility static check.

PASS: backend syntax check.

PASS: SQL structural test.

PASS: payroll calculation test.

PASS: policy HTTP/version/permission regression.

BLOCKED: live production URL and real Netlify Function smoke test because the session cannot access the host.

BLOCKED: frontend production build because frontend dependencies are unavailable in this environment.

## Deploy commands

From the extracted project root:

```bash
npm ci --no-audit --no-fund
npm ci --prefix 04_FRONTEND_WEB --no-audit --no-fund
npm run build --prefix 04_FRONTEND_WEB
node 06_CONG_CU/kiem_tra_deployment_compat.mjs
npx netlify deploy --build --prod
```

For a safe pre-production check:

```bash
npx netlify deploy --build
```

After deployment, check:

```bash
curl -i https://hrpayroll-system.netlify.app/api/health
```

Do not run bootstrap against a database containing production data unless the database owner explicitly authorizes it. The ZIP does not reset or delete database data.
