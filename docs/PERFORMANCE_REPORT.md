# Hiệu năng – HRPayroll 1.1
| Phép đo | Kết quả | Ghi chú |
|---|---|---|
| Tính lương 200 nhân viên / 5 200 bản ghi công (chỉ phần tính) | ≈ 36 ms CPU | `12_payroll_scale.test.mjs` |
| Băm/kiểm tra mật khẩu scrypt | ≈ 26 ms CPU/lần | đo trực tiếp `crypto.scryptSync` |
| Bộ PostgreSQL thật, DB08: 700 request HTTP, 50 lần chấm công đồng thời, 200 NV có lịch sử | p95 xấu nhất 720 ms | máy kiểm thử 2 lõi, PostgreSQL nhúng |
| Bundle frontend | 1 file `index.html` inline (đã build) | Không còn tải font ngoài |
Kết luận: các thao tác đăng nhập và tính lương vượt 10 ms CPU của Workers Free ⇒ production trên Worker cần Workers Paid (`ARCHITECTURE.md` §4).
