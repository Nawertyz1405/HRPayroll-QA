# Kiến trúc – HRPayroll 1.1

## 1. Hiện trạng nhận được (RC9)
- Frontend React 18 + Vite + Tailwind (`04_FRONTEND_WEB`), build ra một `index.html` inline.
- API: một hàm `api(Request) → Response` (`03_BACKEND_API/api.mjs`) chạy trên Netlify Functions, 16 nhóm route, RBAC theo vai trò + phạm vi phòng ban.
- Database: **PostgreSQL** (Supabase), 25 bảng `hrp_*`, RLS + REVOKE cho `anon/authenticated`, trigger chặn sửa nhật ký và dữ liệu kỳ đã khóa, khóa dòng (`SELECT … FOR UPDATE`), advisory lock, chỉ mục duy nhất chống trùng (13 file schema, `install.sql` 1 021 dòng).

## 2. Kiến trúc mục tiêu trên Cloudflare (đã hiện thực, đã kiểm thử local)
```
Trình duyệt ──► Cloudflare Worker "hrpayroll"
                 ├─ Workers Static Assets: 04_FRONTEND_WEB/dist (SPA, _headers bảo mật)
                 └─ /api/* → cloudflare/worker.mjs → api(Request) (mã API giữ nguyên)
                               └─ Hyperdrive (pool + TLS) ──► PostgreSQL production DUY NHẤT (Supabase hiện tại)
```
- `cloudflare/worker.mjs`: mở **một client Postgres cho mỗi request** qua Hyperdrive (`withRequestClient` trong `lib/db.mjs`) – bắt buộc trên Workers vì socket không sống qua request; giao dịch nhiều bước vẫn dùng `withTransaction` như cũ.
- Biến môi trường/secret đưa vào `process.env` (nodejs_compat). Secret đặt bằng `wrangler secret put`, không nằm trong repo.
- Netlify vẫn chạy được (mã không bị phá vỡ): `netlify.toml` giữ nguyên.

## 3. Vì sao KHÔNG dùng D1 làm database
| Nghiệp vụ trọng yếu | PostgreSQL hiện tại | D1 (SQLite) |
|---|---|---|
| Tính lương / duyệt / phát hành đồng thời: đúng 1 bảng lương (G06), duyệt đơn 1 lần (G04, G07) | Giao dịch tương tác + `FOR UPDATE` + advisory lock | Không có giao dịch tương tác (chỉ `batch`), không khóa dòng |
| Nhật ký và kỳ đã khóa không sửa được ở mức DB (G01, G02, G05) | Trigger PL/pgSQL | Trigger SQLite có nhưng phải viết lại toàn bộ 13 file schema |
| Chặn truy cập trực tiếp bằng RLS/REVOKE (G08) | Có | Không có khái niệm role |
| JSONB, `ON CONFLICT`, kiểu NUMERIC tiền tệ | Có | JSON text, số thực |

Chuyển sang D1 buộc phải viết lại lớp dữ liệu và **làm yếu** các bảo đảm đồng thời của nghiệp vụ lương. Theo yêu cầu "không cắt chức năng để ép migration", phương án an toàn là **giữ PostgreSQL làm database production duy nhất** và đưa phần chạy ứng dụng lên Cloudflare qua Hyperdrive (Hyperdrive có trong gói Workers Free, giới hạn 100 000 truy vấn/ngày).

## 4. Giới hạn gói Free (đã đo)
| Thao tác | CPU đo được | Workers Free (10 ms/request) |
|---|---|---|
| Đăng nhập (scrypt, giữ nguyên độ mạnh băm) | ≈ 26 ms | **Vượt** |
| Tính lương 200 nhân viên (chỉ phần tính) | ≈ 36 ms | **Vượt** |
| Đọc danh sách, chấm công, đơn từ | thấp | Đạt |

⇒ Tài liệu gói Free ghi 10 ms; **đo thực tế ngày 17/12/2026 trên tài khoản này**, request tới ~1,02 s CPU vẫn thành công, 0 lỗi (`evidence/cloudflare-cpu-probe-2026-12-17.json`). Vì vậy bản demo chạy trên gói Free, không hạ độ mạnh băm mật khẩu; nếu Cloudflare áp chặt giới hạn (lỗi 1102 trong Observability) thì cần Workers Paid – đó là quyết định chi phí của chủ dự án.

## 5. Thành phần chính
| Thư mục | Vai trò |
|---|---|
| `03_BACKEND_API/lib/routes/*` | 16 nhóm API |
| `03_BACKEND_API/lib/calculations/*`, `payroll.mjs` | Tính công, OT, bảo hiểm, thuế TNCN |
| `03_BACKEND_API/lib/db.mjs` | Lớp dữ liệu PostgreSQL (+ client theo request cho Workers) |
| `02_CO_SO_DU_LIEU/schema/*` | 13 file schema, `install.sql` gộp, `migrations/`, `checks/` |
| `cloudflare/` | Worker, cấu hình wrangler, kiểm thử E2E local |
