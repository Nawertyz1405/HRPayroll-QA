# RC4 - phạm vi kiểm thử
Sửa trạng thái chấm dứt cùng ngày, bỏ ghi chú hợp đồng kế tiếp, giữ nút thao tác phù hợp, ngày chuyển mặc định sớm nhất hợp lệ, lưu ngày kết thúc và lý do trong lịch sử, đồng bộ ngày nghỉ việc.
Chưa nghiệm thu PostgreSQL thật, Playwright, dữ liệu 200 nhân viên, tự đồng bộ vật lý hợp đồng tương lai, điều chỉnh hợp đồng vô thời hạn, quyết toán và xử lý hợp đồng kế tiếp khi nghỉ việc. API hiện chặn chấm dứt nếu còn hợp đồng kế tiếp.
Không phải FINAL.
TAP version 13
# Subtest: office staff leave: only the department head of that department approves; HR, Admin, Accountant, Board, foreman refused
ok 1 - office staff leave: only the department head of that department approves; HR, Admin, Accountant, Board, foreman refused
  ---
  duration_ms: 24.081184
  type: 'test'
  ...
# Subtest: worker leave goes to the foreman of the workshop; rejection needs a reason and is audited
ok 2 - worker leave goes to the foreman of the workshop; rejection needs a reason and is audited
  ---
  duration_ms: 6.588771
  type: 'test'
  ...
# Subtest: manager and foreman requests go to the Board; no self-approval; a peer manager cannot approve
ok 3 - manager and foreman requests go to the Board; no self-approval; a peer manager cannot approve
  ---
  duration_ms: 16.923047
  type: 'test'
  ...
# Subtest: delegation: only a valid, active, recorded delegation lets another person decide; revocation and expiry end it
ok 4 - delegation: only a valid, active, recorded delegation lets another person decide; revocation and expiry end it
  ---
  duration_ms: 15.963319
  type: 'test'
  ...
# Subtest: OT of a foreman is approved by the Board, not by the foreman himself or HR
ok 5 - OT of a foreman is approved by the Board, not by the foreman himself or HR
  ---
  duration_ms: 5.838613
  type: 'test'
  ...
# Subtest: approval rules (pure)
ok 6 - approval rules (pure)
  ---
  duration_ms: 0.418209
  type: 'test'
  ...
# Subtest: contract alerts: 30 days before expiry with the 15-day notice date; after expiry 30-day deadline then conversion
ok 7 - contract alerts: 30 days before expiry with the 15-day notice date; after expiry 30-day deadline then conversion
  ---
  duration_ms: 1.957916
  type: 'test'
  ...
# Subtest: notice periods (Điều 35, 36)
ok 8 - notice periods (Điều 35, 36)
  ---
  duration_ms: 0.402982
  type: 'test'
  ...
# Subtest: termination API: unilateral termination needs enough notice or a stated basis; expiry must match the end date
ok 9 - termination API: unilateral termination needs enough notice or a stated basis; expiry must match the end date
  ---
  duration_ms: 32.544307
  type: 'test'
  ...
# Subtest: accountant policy overview: contract types with salary, insurance and PIT rule of each, and standard days
ok 10 - accountant policy overview: contract types with salary, insurance and PIT rule of each, and standard days
  ---
  duration_ms: 9.877496
  type: 'test'
  ...
1..10
# tests 10
# suites 0
# pass 10
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1078.720499
TAP version 13
# Subtest: search contract number including historical records
ok 1 - search contract number including historical records
  ---
  duration_ms: 65.676116
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 396.415912

> hrpayroll@1.0.0 test:payroll-regression
> node 05_KIEM_THU/05_hoi_quy_tinh_luong.test.mjs

PASS | No punitive late fine | actual=0 | expected=0
PASS | Hourly wage 100000 x 8 hours | actual=800000 | expected=800000
PASS | Separate 20-day probation: no mandatory BHXH for this scenario | actual=0 | expected=0
PASS | Missing tax policy must block calculation | actual=blocked | expected=blocked
PASS | 2026 tax calculation with correct supplied brackets at taxable 30m | actual=2500000 | expected=2500000
0 unresolved / 5 probes

> hrpayroll@1.0.0 build
> npm run build --prefix 04_FRONTEND_WEB


> hrpayroll-web@1.0.0 build
> tsc --noEmit && vite build && node scripts/inline-build.mjs

sh: 1: vite: Permission denied
/tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js:125
		throw new Error(
		      ^

Error: Cannot find module @rollup/rollup-linux-x64-gnu. npm has a bug related to optional dependencies (https://github.com/npm/cli/issues/4828). Please try `npm i` again after removing both package-lock.json and node_modules directory.
    at requireWithFriendlyError (/tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js:125:9)
    at Object.<anonymous> (/tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js:134:22)
    at Module._compile (node:internal/modules/cjs/loader:1730:14)
    at Object..js (node:internal/modules/cjs/loader:1895:10)
    at Module.load (node:internal/modules/cjs/loader:1465:32)
    at Function._load (node:internal/modules/cjs/loader:1282:12)
    at TracingChannel.traceSync (node:diagnostics_channel:322:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:235:24)
    at cjsLoader (node:internal/modules/esm/translators:266:5)
    at ModuleWrap.<anonymous> (node:internal/modules/esm/translators:200:7) {
  [cause]: Error: Cannot find module '@rollup/rollup-linux-x64-gnu'
  Require stack:
  - /tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js
      at Function._resolveFilename (node:internal/modules/cjs/loader:1401:15)
      at defaultResolveImpl (node:internal/modules/cjs/loader:1057:19)
      at resolveForCJSWithHooks (node:internal/modules/cjs/loader:1062:22)
      at Function._load (node:internal/modules/cjs/loader:1211:37)
      at TracingChannel.traceSync (node:diagnostics_channel:322:14)
      at wrapModuleLoad (node:internal/modules/cjs/loader:235:24)
      at Module.require (node:internal/modules/cjs/loader:1487:12)
      at require (node:internal/modules/helpers:135:16)
      at requireWithFriendlyError (/tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js:103:10)
      at Object.<anonymous> (/tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js:134:22) {
    code: 'MODULE_NOT_FOUND',
    requireStack: [
      '/tmp/rc4/Du_Lieu_Goc_Den_26-11/HRPayroll/04_FRONTEND_WEB/node_modules/rollup/dist/native.js'
    ]
  }
}

Node.js v22.16.0
