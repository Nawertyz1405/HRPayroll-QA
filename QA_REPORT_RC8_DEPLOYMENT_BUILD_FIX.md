# Deployment build fix

The supplied command log exposed a real packaging problem: the previous ZIP contained the malformed `Policies.tsx` JSX and therefore `npm run build --prefix 04_FRONTEND_WEB` failed with TS2657/TS17002/TS1005. The policy page has been rewritten with balanced JSX while preserving the existing UI and policy workflows.

The command using PowerShell backticks was also not valid in the user's CMD prompt. In CMD, use the test command on one line:

`node --test 05_KIEM_THU/48_policy_http_rc4.test.mjs 05_KIEM_THU/49_ot_config_rc5.test.mjs 05_KIEM_THU/51_to_san_xuat_rc8.test.mjs 05_KIEM_THU/52_doi_soat_doc_lap_mau.test.mjs`

The current sandbox could not complete frontend dependency installation, so it could not produce a local `dist` build here. The customer should run `npm ci --prefix 04_FRONTEND_WEB --no-audit --no-fund` again, then `npm run build --prefix 04_FRONTEND_WEB`. The source JSX itself is now balanced; the previous error was not caused by the user's command.
