# Báo cáo chuyển đổi – HRPayroll

## Phạm vi
Chỉ chuyển **lớp chạy ứng dụng** (Netlify Functions → Cloudflare Worker). **Database không đổi**: PostgreSQL hiện tại tiếp tục là database production duy nhất (lý do: `ARCHITECTURE.md` §3). Vì vậy không có sao chép dữ liệu, không có hai nguồn dữ liệu song song.

## Đã kiểm chứng
| Bước | Minh chứng |
|---|---|
| Worker chạy mã API nguyên vẹn trên workerd, nối PostgreSQL 17 thật qua Hyperdrive (local) | `evidence/cloudflare-local-e2e.json` – 10/10 kiểm tra nghiệp vụ + 11 kiểm tra giao diện |
| `install.sql` cài trên database mới, `schema_version = 006-production-team`, `schema_ready = true` qua Worker | CF01 |
| Đồng thời qua Worker: 5 lần chấm công cùng lúc → 1 bản ghi | CF07 |
| Bảo đảm ở mức DB vẫn giữ: nhật ký không sửa được | CF08 |
| Bộ PostgreSQL thật của dự án (52 ca) sau khi sửa | `evidence/realdb-postgresql17-final.txt` |

## Đối soát khi chuyển chính thức
Do cùng một database, đối soát là kiểm tra **cùng nguồn**: `/api/health` trên Netlify và trên Worker phải trả cùng `schema_version`; đăng nhập cùng tài khoản staging và so 1 kỳ lương đã phát hành (tổng gross/net, số dòng) giữa hai giao diện. Chạy `02_CO_SO_DU_LIEU/checks/check_schema.sql` trước và sau.

## Các bước chuyển chính thức (cần chủ dự án đồng ý + quyền)
1. `npx wrangler hyperdrive create hrpayroll-db --connection-string="<Supabase direct/pooler URL>"` trên máy chủ dự án; dán id vào `cloudflare/wrangler.jsonc`.
2. `npx wrangler secret put HRPAYROLL_JWT_SECRET` (dùng **cùng** secret với Netlify để token hiện có vẫn hợp lệ trong giai đoạn song song).
3. Nâng Workers Paid (nếu đồng ý chi phí) → `npm run cf:deploy`.
4. Đối soát như trên; chạy song song tối thiểu một kỳ lương; sau đó mới chuyển tên miền. **Không xóa site Netlify** trước khi được đồng ý.
Rollback: trỏ tên miền lại Netlify; database không bị thay đổi bởi việc chuyển.
