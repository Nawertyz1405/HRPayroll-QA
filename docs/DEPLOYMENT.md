# Triển khai – HRPayroll 1.1
## A. Netlify (đang dùng, giữ nguyên)
Xem `01_TAI_LIEU/03_HUONG_DAN_TRIEN_KHAI.md`. Lưu ý gói 1.1 thêm `04_FRONTEND_WEB/public/_headers` (Netlify cũng đọc file này).
## B. Cloudflare Worker + Hyperdrive (đã sẵn sàng, chưa deploy)
```bash
npm ci && npm ci --prefix 04_FRONTEND_WEB
npm run cf:e2e                       # kiểm thử E2E local: workerd + PostgreSQL 17 thật
npx wrangler login                   # trên máy của bạn
npx wrangler hyperdrive create hrpayroll-db --connection-string="postgres://…"   # chuỗi kết nối Supabase
#   → dán id vào cloudflare/wrangler.jsonc ("hyperdrive"[0].id)
npx wrangler secret put HRPAYROLL_JWT_SECRET --config cloudflare/wrangler.jsonc
npm run cf:deploy                    # cần Workers Paid cho đăng nhập/tính lương (ARCHITECTURE §4)
```
Sau deploy: `GET /api/health` phải trả 200, `schema_ready: true`, `schema_version` bằng bản Netlify. CI: `.github/workflows/ci.yml`; deploy thủ công: `deploy-cloudflare.yml` (secret `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).
