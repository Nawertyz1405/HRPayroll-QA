# HRPayroll – Quản lý nhân sự, chấm công và tính lương

[![HRPayroll CI](https://github.com/Nawertyz1405/HRPayroll-QA/actions/workflows/ci.yml/badge.svg)](https://github.com/Nawertyz1405/HRPayroll-QA/actions/workflows/ci.yml)
[![Deploy](https://github.com/Nawertyz1405/HRPayroll-QA/actions/workflows/deploy-cloudflare.yml/badge.svg)](https://github.com/Nawertyz1405/HRPayroll-QA/actions/workflows/deploy-cloudflare.yml)
[![Production check](https://github.com/Nawertyz1405/HRPayroll-QA/actions/workflows/prod-check.yml/badge.svg)](https://github.com/Nawertyz1405/HRPayroll-QA/actions/workflows/prod-check.yml)

Hệ thống quản lý nhân sự, chấm công và tính lương cho doanh nghiệp có khối văn phòng và khối sản xuất: hồ sơ nhân viên, hợp đồng, phân ca, chấm công, đơn từ, làm thêm giờ, khóa công, chính sách thuế/bảo hiểm, bảng lương, phiếu lương điện tử, báo cáo và nhật ký. Dữ liệu dự án bắt đầu từ 01/07/2026.

## Demo trực tuyến

**https://hrpayroll-demo.pages.dev** — Cloudflare Workers + Hyperdrive + PostgreSQL 17 (Neon, gói Free, Singapore). Dữ liệu tổng hợp: 200 nhân viên, 15 tài khoản, 28.792 lượt chấm công, 5 kỳ lương đã khóa, 991 phiếu lương (không phải dữ liệu nhân sự thật).

Mật khẩu chung cho mọi tài khoản demo: `Demo@12345678`. Gợi ý: `ceo1` (Giám đốc), `acc1` (Kế toán), `hr1` (Nhân sự), `nv010` (Nhân viên), `sx010` (Công nhân) — chi tiết quyền ở bảng bên dưới.

| Bảng lương (máy tính) | Tổng quan (điện thoại) |
|---|---|
| ![Bảng lương](docs/evidence/production/2026-12-17/desktop-payroll.png) | <img src="docs/evidence/production/2026-12-17/mobile-dashboard.png" width="260" alt="Tổng quan trên điện thoại"> |

## Kết quả kiểm thử (17/12/2026)

| Hạng mục | Kết quả | Minh chứng |
|---|---|---|
| Nhóm kiểm tra trên PostgreSQL 17 thật | 54/54 | [QA_PORTFOLIO.md](QA_PORTFOLIO.md) |
| Mutation testing | 111/111 biến thể lỗi bị phát hiện | `npm run test:mutation` |
| Thưởng chuyên cần 500.000 đ (đủ công, không đi muộn) + thưởng khác cộng thêm | đạt, gồm mốc 20/21 phút | `05_KIEM_THU/53*.test.mjs` |
| Đồng thời: 10 yêu cầu chấm công cùng lúc | không trùng, không mất | [QA_PORTFOLIO.md](QA_PORTFOLIO.md) |
| Cloudflare Worker + Hyperdrive, E2E cục bộ | 10/10 | `npm run cf:e2e` |
| Production, Chromium desktop + mobile, đăng nhập Giám đốc thật | 20/20 trang, 0 lỗi console/server, 0 tràn ngang | [docs/evidence/production/](docs/evidence/production/) |

**Giới hạn:** dữ liệu demo; chưa nghiệm thu chính sách thuế/bảo hiểm để chi trả lương thật. Lần mở đầu sau thời gian nghỉ chậm (đo được tới 21–25 s) vì Neon Free tạm dừng database khi không dùng; khi đã chạy, các trang tải trong khoảng 2–7 s.

## Tổng quan nghiệp vụ

**Quy trình lương:** khóa công → tính lương → đối soát công, OT, phụ cấp, thuế, bảo hiểm → trình duyệt (Kế toán) → Ban Giám đốc duyệt → Kế toán phát hành → chi trả theo bảng đã duyệt. Bảng lương nháp có thể bổ sung nhân viên còn thiếu, tính lại các dòng lệch dữ liệu và rà soát miễn thuế OT/làm đêm; bảng bị từ chối được Kế toán mở lại để đối soát. Bảng đã phát hành không bị sửa.

Đây là sản phẩm đồ án: không dùng để chi trả lương thật khi các phiên bản chính sách thuế/bảo hiểm chưa được người có thẩm quyền xác minh trong hệ thống. Kết quả kiểm thử và quy tắc nghiệp vụ: [Kết quả kiểm thử](01_TAI_LIEU/01_KET_QUA_KIEM_THU.md). Tài liệu đặc tả (SRS, User Story, mô hình hóa) trong `01_TAI_LIEU/Word/`.

## Cấu trúc dự án

| Thư mục | Nội dung |
|---|---|
| `01_TAI_LIEU/` | Kết quả kiểm thử, hướng dẫn triển khai, dữ liệu demo, xử lý sự cố, bản đồ chức năng và ba tài liệu Word |
| `02_CO_SO_DU_LIEU/` | Schema PostgreSQL theo nghiệp vụ (`schema/`), `install.sql`, migration tùy chọn và truy vấn kiểm tra |
| `03_BACKEND_API/` | API Netlify Functions, phân quyền, tính lương, thuế, bảo hiểm |
| `04_FRONTEND_WEB/` | Giao diện React/Vite |
| `05_KIEM_THU/` | Bộ kiểm thử và dữ liệu tham chiếu cho diễn tập nâng cấp database |
| `06_CONG_CU/` | Chạy cục bộ, tạo dữ liệu demo, gộp schema, kiểm tra cấu hình Netlify |

Ở thư mục gốc: `netlify.toml` cấu hình triển khai, `.env.example` mô tả biến môi trường, `package-lock.json` cố định phiên bản thư viện. Các tệp `.bat` dùng trên Windows: `1_CHAY_KIEM_NGHIEM.bat` (kiểm nghiệm nhanh), `TEST_ALL.bat` (toàn bộ kiểm thử), `2_TRIEN_KHAI_NETLIFY.bat` (triển khai), `3_CHAY_WEB_TREN_MAY.bat` (chạy trên máy).

## Chạy demo trên máy

Cài Node.js từ 22 trở lên. Trong thư mục chứa tệp này, chạy:

```sh
npm ci
npm ci --prefix 04_FRONTEND_WEB
npm start
```

Trình chạy bật PostgreSQL 17 cục bộ, tạo schema và nạp dữ liệu lần đầu. Mở [ứng dụng](http://localhost:8888) và [kiểm tra API](http://localhost:8888/api/health). Dừng bằng Ctrl+C. Cơ sở dữ liệu cục bộ lưu trong `.du-lieu-local/`. `npm run reset:local` xóa cơ sở dữ liệu demo cục bộ trước khi tạo lại, chỉ dùng khi không cần giữ dữ liệu đó.

| Vai trò | Tài khoản mẫu | Luồng sử dụng |
|---|---|---|
| Nhân viên văn phòng | `nv010` | Chấm công theo tháng hoặc kỳ 26–25, đặt PIN để mở phiếu lương đã phát hành |
| Công nhân | `sx010` | Xem công, lịch phân ca và phiếu lương cá nhân |
| HR | `hr1` | Hồ sơ, hợp đồng và cảnh báo hợp đồng, quỹ phép năm, theo dõi đơn nghỉ (không duyệt), khóa kỳ công |
| Kế toán | `acc1` | Tính lương kỳ đã khóa, đối soát, rà soát miễn thuế, xác minh chính sách, trình duyệt; **phát hành** bảng lương đã được duyệt và chi trả, xuất CSV |
| Giám đốc | `ceo1` | **Duyệt hoặc từ chối** bảng lương (không phát hành), duyệt đơn của Trưởng phòng/Quản đốc, xem phần bảo hiểm doanh nghiệp |
| Quản trị | `admin` | Quản lý tài khoản, xem nhật ký; không duyệt và không xem dữ liệu nghiệp vụ |

Mật khẩu chỉ dùng cho demo là `Demo@12345678`. Danh sách tài khoản còn lại có trong [Tài khoản demo](01_TAI_LIEU/05_TAI_KHOAN_DEMO.md). Các kênh FaceID, vân tay và GPS/Wi-Fi trong bản demo dùng dữ liệu mô phỏng.

## Dữ liệu

- `02_CO_SO_DU_LIEU/install.sql` cài các bảng, khóa, RLS và trigger; chạy lại nhiều lần an toàn. Cài đặt trên PostgreSQL mới cần các role `anon` và `authenticated` mà Supabase cung cấp sẵn.
- Mọi lệnh sinh dữ liệu mẫu chỉ chạy khi `HRPAYROLL_ENVIRONMENT=demo` (riêng `npm start` tự đặt cho CSDL cục bộ của nó).
- `npm run seed:demo` nạp 200 nhân viên, 15 tài khoản và dữ liệu theo kỳ **từ 01/07/2026** (kỳ 07/2026: 01/07–25/07; kỳ 08/2026: 26/07–25/08; sau đó 26–25) trên cơ sở dữ liệu demo mới đã cài schema; các kỳ đã kết thúc được khóa và phát hành lương giả lập, kỳ hiện tại để mở. Mốc đổi được bằng `HRPAYROLL_PROJECT_START`. Tác vụ từ chối chạy lại khi đã có tài khoản.
- Với cơ sở dữ liệu đang có: sao lưu, chạy thử trên bản sao rồi chạy lại `install.sql` (xem [Hướng dẫn triển khai](01_TAI_LIEU/03_HUONG_DAN_TRIEN_KHAI.md), Trường hợp B). Không chạy seed vào cơ sở dữ liệu có sẵn; kỳ đã phát hành giữ nguyên.

## Quy tắc chuyên cần và tăng ca

Điều chỉnh trong **Bảo hiểm & Thuế → Điều chỉnh cấu hình lương → Tạo phiên bản cấu hình**. Người có quyền cấu hình chọn ngày hiệu lực, điều kiện chuyên cần và lý do thay đổi. Giữ mặc định của bản gốc khi chưa chọn chính sách mới.

| Mã | Điều kiện khi đủ công chuẩn |
| --- | --- |
| grace | Tối đa ba lần muộn mỗi tháng, mỗi lần tối đa năm phút |
| period20 | Tổng thời gian muộn trong kỳ không quá 20 phút |
| each20 | Mỗi lần muộn không quá 20 phút |

Tiền thưởng mặc định là 500.000 đồng. Kiểm thử bao gồm mốc 20 và 21 phút, thiếu công, khoản thưởng nhập tay, quyền cấu hình và kế thừa phiên bản.

Chỉ phân công OT cho khối sản xuất có hợp đồng hiệu lực. Chấm ra muộn ở khối văn phòng vẫn giữ giờ thực tế. Đơn nghỉ khối sản xuất cần có lịch ca ở những ngày làm việc. Lịch sử và các bảng lương đã duyệt không tự tính lại. Cần đối chiếu chính sách nội bộ trước khi áp dụng cho nhân viên thật.

Chạy riêng các ca hồi quy bằng `node --test 05_KIEM_THU/48*.test.mjs 05_KIEM_THU/49*.test.mjs 05_KIEM_THU/50*.test.mjs 05_KIEM_THU/53*.test.mjs` trong Bash. Với kiểm thử trình duyệt, cài thư viện tại 05_KIEM_THU/browser và đặt HRP_QA_BROWSER=1, HRP_CHROME_PATH trỏ tới Chrome trước khi chạy `npm run test:realdb`.

## Kiểm thử

- Toàn bộ: `npm run test:all` (Windows: `TEST_ALL.bat`). Báo cáo tạo trong `qa-results/index.html`. Nếu không tải được Chromium của Playwright, đặt `HRP_CHROME_PATH` tới Chrome đã cài. Hướng dẫn chi tiết: [HUONG_DAN_AUTO_TEST.md](HUONG_DAN_AUTO_TEST.md).
- Theo nhóm: `npm run test:offline`, `npm run test:payroll-period`, `npm run test:business`, `npm run test:security`, `npm run test:srs`, `npm run test:realdb` (PostgreSQL 17 tạm), `npm run test:coverage`, `npm run test:mutation`, `npm run check:netlify`.
- `npm run qa` chạy kiểm nghiệm nhanh; runner trả mã lỗi nếu còn hạng mục chưa được nghiệm thu, kể cả khi các bài đã chạy đều đạt.

## Triển khai Cloudflare (bản demo trực tuyến)

Workflow `.github/workflows/deploy-cloudflare.yml` chạy khi push lên `main`:
kiểm thử offline (chặn deploy nếu lỗi) → cài `install.sql` nếu database trống → tạo/dùng lại Hyperdrive `hrpayroll-db`
→ build giao diện + `wrangler deploy` (Worker `hrpayroll`, `HRPAYROLL_ENVIRONMENT=demo`) → tạo `HRPAYROLL_JWT_SECRET` nếu chưa có
→ nạp dữ liệu demo một lần bằng `06_CONG_CU/tao_du_lieu_demo.mjs` từ máy chạy CI → smoke test `/api/health`.
Sau đó `prod-check.yml` đăng nhập bằng Chromium (desktop + mobile), ghi lỗi console/server, thời gian tải, tràn ngang và ảnh chụp vào `docs/evidence/production/`.

| Thành phần | Giá trị |
|---|---|
| Địa chỉ công khai | `https://hrpayroll-demo.pages.dev` (Pages chỉ chuyển tiếp tới Worker; `workers.dev` tắt) |
| Database | PostgreSQL 17 trên Neon Free (một database chính thức), truy cập qua Hyperdrive |
| Secret GitHub | `CLOUDFLARE_API_TOKEN`, `DATABASE_URL` (không bao giờ ghi vào repo) |

Vì sao không dùng D1: nghiệp vụ lương cần 25 bảng PostgreSQL, trigger khóa sổ và khóa dòng chống tính lương trùng; D1 (SQLite) không giữ được các bảo đảm này nên giữ PostgreSQL và nối qua Hyperdrive.
CPU: tài liệu Workers Free ghi 10 ms/yêu cầu; đăng nhập (scrypt) và tính lương cần nhiều hơn. Đo thực tế trên tài khoản này, yêu cầu tới ≈1 s CPU vẫn chạy (0 lỗi) — [docs/evidence/cloudflare-cpu-probe-2026-12-17.json](docs/evidence/cloudflare-cpu-probe-2026-12-17.json); việc nạp toàn bộ lịch sử (≈2 s CPU) vượt giới hạn nên chạy từ CI. Chi tiết: [kiến trúc](docs/ARCHITECTURE.md), [triển khai](docs/DEPLOYMENT.md).

## Triển khai Netlify (bản cũ, vẫn giữ)

Dùng thư mục này làm thư mục gốc của dự án. Netlify đọc `netlify.toml` để cài dependency frontend, build Vite và đóng gói API. Chỉ đặt `SUPABASE_DATABASE_URL` và `HRPAYROLL_JWT_SECRET` trong biến server của Netlify. Chi tiết: [Hướng dẫn triển khai](01_TAI_LIEU/03_HUONG_DAN_TRIEN_KHAI.md). Sau khi triển khai, `/api/health` phải trả HTTP 200 với `schema_ready: true`.

## Chạy local cùng database với website

`npm start` chạy PostgreSQL demo riêng. Để local dùng cùng dữ liệu với Netlify hoặc môi trường staging, cấu hình cùng `SUPABASE_DATABASE_URL` và các biến backend tương ứng, gồm `HRPAYROLL_JWT_SECRET` và các thiết lập chế độ nghiệp vụ. Sau đó chạy `npm start -- --shared-db --no-open`. Đặt biến môi trường ở hệ điều hành hoặc dùng Node 22+ với `node --env-file=.env 06_CONG_CU/chay_fullstack.mjs --shared-db --no-open`. Chỉ dùng nội bộ. File .env không thuộc gói triển khai hay frontend.

Với database đã có schema 005, chạy `02_CO_SO_DU_LIEU/migrations/20261205_production_team.sql` trên database mục tiêu và triển khai cùng revision trên Netlify. Kiểm tra /api/health ở cả hai đầu phải có schema_version 006-production-team. Cùng phiên bản schema không đủ để xác nhận cùng dữ liệu, vì vậy cần chọn cùng database và đối chiếu bằng tài khoản staging. Shared mode chỉ kiểm tra schema khi khởi động, không seed, migrate hay reset database chung tự động. Các thao tác ghi ở local trong chế độ này tác động trực tiếp lên database dùng chung.

## Tác giả

Nawertyz1405 — đồ án dùng trong hồ sơ xin việc (phát triển + QA).
