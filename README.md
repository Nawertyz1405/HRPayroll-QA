# HRPayroll

Hệ thống quản lý nhân sự, chấm công và tính lương (React + Node.js + PostgreSQL).

**Demo:** https://hrpayroll-demo.pages.dev — tài khoản `ceo1`, `hr1`, `acc1`, `nv010`, `sx010`, mật khẩu chung `Demo@12345678` (dữ liệu mẫu).

## Cài và chạy

Cần Node.js 22 trở lên.

```sh
npm ci
npm ci --prefix 04_FRONTEND_WEB
npm start
```

Mở http://localhost:8888. Lần đầu chạy, chương trình tự bật PostgreSQL cục bộ và nạp dữ liệu mẫu. Dừng bằng Ctrl+C.

## Cách dùng

| Tài khoản | Vai trò | Làm gì |
|---|---|---|
| `nv010` / `sx010` | Nhân viên / Công nhân | Chấm công, xem lịch ca, xem phiếu lương |
| `hr1` | Nhân sự | Hồ sơ, hợp đồng, ca làm, khóa kỳ công |
| `acc1` | Kế toán | Tính lương, đối soát, trình duyệt, phát hành phiếu lương |
| `ceo1` | Giám đốc | Duyệt hoặc từ chối bảng lương |
| `admin` | Quản trị | Quản lý tài khoản, xem nhật ký |

Quy trình lương: khóa công → tính lương → trình duyệt → Giám đốc duyệt → phát hành phiếu lương.

## Kiểm thử

`npm run test:all` — kết quả trong `qa-results/index.html`.

Tài liệu chi tiết (kiến trúc, triển khai, kết quả kiểm thử): [docs/CHI_TIET.md](docs/CHI_TIET.md) · [QA_PORTFOLIO.md](QA_PORTFOLIO.md)
