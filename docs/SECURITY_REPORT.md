# Báo cáo bảo mật – HRPayroll 1.1

| Hạng mục | Kết quả | Minh chứng |
|---|---|---|
| Băm mật khẩu scrypt (N mặc định), so sánh thời gian hằng | Giữ nguyên; chạy được trên workerd | CF04 |
| JWT HS256, thu hồi khi khóa / đặt lại mật khẩu / đổi vai trò; chặn `alg:none`, payload đổi, secret đoán | Đạt | 20_bao_mat_sau (PASS) |
| RBAC: ma trận vai trò × endpoint, 88 ca phân quyền | Đạt | 04a, 14, 20, 35 (PASS) |
| RLS + REVOKE cho anon/authenticated; nhật ký append-only; kỳ khóa không sửa được ở mức DB | Đạt trên PostgreSQL 17 thật | G01, G02, G05, G08; CF08 |
| Đồng thời: chấm công, duyệt đơn, duyệt OT, tính lương chỉ thành công một lần | Đạt | G03, G04, G06, G07; CF07 |
| Secret trong repo/bundle | Không có (test #21); gói zip mới loại `jwt-secret.txt` | 20_bao_mat_sau, DEFECT H-06 |
| Phụ thuộc | npm audit: backend 0, frontend 0 (sau nâng react-router) | – |
| Header bảo mật (Worker + `_headers`) | nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy | CF09 |
| CORS | `HRPAYROLL_ALLOWED_ORIGIN` (mặc định `*` – **khuyến nghị đặt đúng tên miền khi production**) | – |
| Mã setup bootstrap | Chỉ khi có `HRPAYROLL_SETUP_KEY`; xóa sau khi tạo dữ liệu | CF02 |
Rủi ro còn lại: CORS mặc định `*` (token Bearer nên rủi ro CSRF thấp); thiết bị FaceID/GPS chỉ mô phỏng.
