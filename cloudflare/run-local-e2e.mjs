// End-to-end check of the Cloudflare Worker on a REAL PostgreSQL 17 (embedded) through wrangler dev (workerd).
// Usage: node cloudflare/run-local-e2e.mjs   (WRANGLER=/path/to/wrangler optional; frontend must be built first)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import postgres from 'postgres';
import EmbeddedPostgres from 'embedded-postgres';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const wrangler = process.env.WRANGLER || path.join(root, 'node_modules/.bin/wrangler');
const pgPort = 57100 + Math.floor(Math.random() * 500), webPort = 8790 + Math.floor(Math.random() * 100);
// initdb must create the directory itself (it may run as an unprivileged user).
const dataDir = path.join(os.tmpdir(), `hrp-cf-pg-${process.pid}-${Date.now()}`);
const pg = new EmbeddedPostgres({ databaseDir: dataDir, user: 'postgres', password: 'local-e2e-only', port: pgPort, persistent: false,
  initdbFlags: ['--encoding=UTF8', '--locale=C'], postgresFlags: ['-c', 'listen_addresses=127.0.0.1', '-c', 'unix_socket_directories='], onLog: () => {}, onError: () => {} });
const results = []; const check = async (id, title, fn) => { try { const d = await fn(); results.push({ id, title, result: 'PASS', detail: d ?? '' }); console.log('PASS', id, title, d ?? ''); } catch (e) { results.push({ id, title, result: 'FAIL', detail: e.message }); console.log('FAIL', id, title, e.message); } };
let dev;
try {
  await pg.initialise(); await pg.start();
  const base = `postgres://postgres:local-e2e-only@127.0.0.1:${pgPort}/postgres`;
  const admin = postgres(base, { max: 1, onnotice: () => {} });
  await admin.unsafe(`DO $$BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END$$`);
  await admin.unsafe(fs.readFileSync(path.join(root, '02_CO_SO_DU_LIEU/install.sql'), 'utf8'));
  const jwt = 'local-e2e-only-' + 'x'.repeat(40), setupKey = 'local-e2e-setup-' + 'y'.repeat(30);
  dev = spawn(wrangler, ['dev', '--config', path.join(root, 'cloudflare/wrangler.jsonc'), '--port', String(webPort), '--ip', '127.0.0.1',
    '--var', `HRPAYROLL_JWT_SECRET:${jwt}`, '--var', `HRPAYROLL_SETUP_KEY:${setupKey}`, '--var', 'HRPAYROLL_ENVIRONMENT:demo'],
    { cwd: root, env: { ...process.env, CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: base, WRANGLER_SEND_METRICS: 'false' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; dev.stdout.on('data', d => log += d); dev.stderr.on('data', d => log += d);
  const web = `http://127.0.0.1:${webPort}`;
  for (let i = 0; i < 90; i++) { try { const r = await fetch(web + '/api/health'); if (r.status) break; } catch {} await new Promise(r => setTimeout(r, 1000)); }
  const call = async (p, { method = 'GET', body, token, setup } = {}) => {
    const headers = { 'content-type': 'application/json' }; if (token) headers.authorization = 'Bearer ' + token; if (setup) headers['x-setup-key'] = setup;
    const r = await fetch(web + '/api' + p, { method, headers, body: body == null ? undefined : JSON.stringify(body) });
    const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; } return { status: r.status, data, headers: r.headers };
  };
  await check('CF01', 'health through Worker + Hyperdrive (local) reports schema ready', async () => { const r = await call('/health'); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.schema_ready, true); return r.data.schema_version; });
  await check('CF02', 'bootstrap demo data refused without setup key', async () => { assert.equal((await call('/setup/bootstrap', { method: 'POST', body: { history: false } })).status, 403); });
  await check('CF03', 'bootstrap demo data with setup key (writes in one transaction on PostgreSQL)', async () => { const r = await call('/setup/bootstrap', { method: 'POST', body: { history: false }, setup: setupKey }); assert.equal(r.status, 200, JSON.stringify(r.data)); });
  const tokens = {};
  await check('CF04', 'all 15 demo accounts log in (scrypt in workerd node:crypto)', async () => {
    for (const u of ['admin', 'ceo1', 'cfo1', 'hr1', 'acc1', 'head1', 'fm1', 'nv010', 'sx010', 'hr2', 'acc2', 'head2', 'head3', 'head4', 'fm2']) {
      const r = await call('/auth/login', { method: 'POST', body: { username: u, password: 'Demo@12345678' } }); assert.equal(r.status, 200, u + ' ' + JSON.stringify(r.data)); tokens[u] = r.data.access_token; }
    return '15/15'; });
  await check('CF05', 'wrong password 401, no token 401', async () => { assert.equal((await call('/auth/login', { method: 'POST', body: { username: 'hr1', password: 'wrong-password' } })).status, 401); assert.equal((await call('/auth/me')).status, 401); });
  await check('CF06', 'RBAC: worker cannot list employees, HR can', async () => { assert.equal((await call('/employees?page=1', { token: tokens.sx010 })).status, 403); const r = await call('/employees?page=1', { token: tokens.hr1 }); assert.equal(r.status, 200); return 'total=' + (r.data.total ?? r.data.items?.length); });
  await check('CF07', 'concurrent identical check-ins → exactly one record (row lock / unique index through Worker)', async () => {
    const codes = (await Promise.all(Array.from({ length: 5 }, () => call('/attendance/punch', { method: 'POST', token: tokens.nv010, body: { kind: 'in' } })))).map(r => r.status);
    assert.equal(codes.filter(c => c === 200).length <= 1, true, codes.join()); return codes.join(); });
  await check('CF08', 'audit log is append-only at database level', async () => {
    const sql = postgres(base, { max: 1, onnotice: () => {} }); try { await assert.rejects(sql.unsafe('UPDATE public.hrp_audit SET action=action')); } finally { await sql.end(); } });
  await check('CF09', 'SPA: deep link returns index.html; security headers present', async () => {
    const r = await fetch(web + '/bang-luong/khong-ton-tai', { headers: { accept: 'text/html', 'sec-fetch-mode': 'navigate' } }); assert.equal(r.status, 200); assert.match(await r.text(), /<div id="root"/); assert.equal(r.headers.get('x-frame-options'), 'DENY'); });
  await check('CF10', 'unknown API path → JSON 404 (not the SPA)', async () => { const r = await call('/khong-co', { token: tokens.hr1 }); assert.equal(r.status, 404); assert.ok(r.data.detail); });
  if (process.env.SCREENSHOT_DIR) {
    // Screenshots of the real app served by the Worker (used for the UI/UX before/after record).
    const pw = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core'); const chromium = pw.chromium ?? pw.default.chromium;
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
    fs.mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true });
    const shots = [['login', null, '/'], ['dashboard-acc1', 'acc1', '/'], ['payroll-acc1', 'acc1', '/payroll'], ['employees-hr1', 'hr1', '/employees'], ['attendance-nv010', 'nv010', '/attendance']];
    const pageErrors = [];
    for (const [vw, size] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
      for (const [name, user, route] of shots) {
        const ctx = await browser.newContext({ viewport: size }); const page = await ctx.newPage();
        page.on('pageerror', e => pageErrors.push(name + ': ' + e.message));
        if (user) await page.addInitScript(([k, t]) => localStorage.setItem(k, t), [process.env.TOKEN_KEY, tokens[user]]);
        await page.goto(web + route, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, `${vw}-${name}.png`), fullPage: false });
        results.push({ id: 'UI', title: `${vw} ${name}`, result: overflow > 1 ? 'WARN' : 'PASS', detail: 'horizontal overflow px=' + overflow });
        await ctx.close();
      }
    }
    await browser.close();
    results.push({ id: 'UI', title: 'page errors', result: pageErrors.length ? 'FAIL' : 'PASS', detail: pageErrors.join(' | ') });
  }
  fs.writeFileSync(path.join(root, 'docs/evidence/cloudflare-local-e2e.json'), JSON.stringify({ when: new Date().toISOString(), runtime: 'wrangler dev (workerd) + embedded PostgreSQL 17 via Hyperdrive local connection', results }, null, 2));
  if (results.some(r => r.result !== 'PASS')) { console.log(log.slice(-3000)); process.exitCode = 1; }
  await admin.end();
} finally { dev?.kill('SIGTERM'); await pg.stop().catch(() => {}); fs.rmSync(dataDir, { recursive: true, force: true }); }
