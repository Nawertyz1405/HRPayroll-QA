# Patch UTF8 / Netlify attendance
- Local embedded PostgreSQL initdb uses UTF8 and locale C; CREATE DATABASE explicitly uses UTF8/template0. Existing non-UTF8 local demo database needs reset (local only).
- GPS/Wi-Fi defaults are available only when HRPAYROLL_ENVIRONMENT=demo and HRPAYROLL_DEVICE_MODE=simulated; explicit empty or invalid configuration remains disabled. No real device integration.
- Attendance demo overlay reads history, policy and scoped approved explanations in one SQL round trip. Leave query is limited by employee and date overlap, projects only needed fields. Existing pagination and payroll rules retained. Optional HRPAYROLL_API_TIMING=1 logs timing without personal data.
- No schema or Supabase data changes. No live deploy performed. Timeout root cause not confirmed without Netlify logs; SQL performance on Supabase and Windows startup remain unverified.
- Test log below is mock API regression, not real PostgreSQL or live Netlify.
