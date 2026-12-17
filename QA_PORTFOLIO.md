# HRPayroll | Kiểm thử nghiệp vụ và tính nhất quán dữ liệu

Môi trường kiểm thử dùng PostgreSQL 17 và dữ liệu demo. Xem HUONG_DAN_AUTO_TEST.md để thiết lập trên cơ sở dữ liệu thử nghiệm riêng. Các báo cáo RC phản ánh từng phiên bản cũ. Kết quả dưới đây ứng với lần chạy trong gói này.

| Rủi ro | Cách kiểm tra | Kết quả quan sát |
|---|---|---|
| Chấm công trùng (G03) | Gửi 10 yêu cầu vào ca đồng thời, kiểm tra mã HTTP và đếm bản ghi | Một HTTP 200, chín HTTP 409, một bản ghi |
| Trừ phép nhiều lần (G04) | Gửi ba yêu cầu duyệt cùng đơn, so sánh số dư trước và sau, lặp với năm đơn | Mỗi đơn được duyệt một lần và trừ đúng một ngày |
| Tính lương trùng (G06) | Gọi tính lương ba lần đồng thời | Chỉ một lần tính được ghi nhận |
| Tự sinh OT cho khối văn phòng (DB19) | Dùng đồng hồ giả để chấm ra muộn sau khi sửa lỗi | Lưu giờ ra, không tạo OT |
| Mất dữ liệu khi khôi phục (DB33) | Sao lưu, phục hồi, so số dòng và nội dung từng bảng | Khớp trên dữ liệu thử nghiệm |

## Minh chứng

- Xem 05_KIEM_THU/07a_rang_buoc_va_dong_thoi.mjs và 05_KIEM_THU/31_cham_cong_dong_ho_gia.test.mjs. Đối chiếu mã kiểm tra trong docs/qa-20261217/database.json với 54/54 nhóm đạt. DB33 có biên bản riêng trong restore.txt.
- Playwright kiểm tra đăng nhập với 15 tài khoản demo. Ma trận giao diện có 35 tổ hợp giữa 7 tài khoản và 5 cấu hình màn hình mô phỏng. Không cộng các số này vào 54 nhóm.
- Bộ kiểm thử phát hiện 111/111 biến thể lỗi đã tạo. Chỉ số này đo khả năng phát hiện các biến thể đã chọn, không thể suy ra độ bao phủ toàn bộ mã nguồn.

## Khi trình bày G03

Nếu chỉ kiểm tra mã HTTP, có thể bỏ sót trường hợp hệ thống ghi thêm dữ liệu trước khi trả lỗi. Vì vậy cần đếm số bản ghi trong cơ sở dữ liệu sau khi tất cả yêu cầu kết thúc. Nếu chỉ đếm bản ghi, có thể bỏ sót lỗi máy chủ HTTP 500 ở các yêu cầu còn lại.

## Ca kiểm thử bổ sung cho kỳ 26–25

Dùng dữ liệu giả lập, đủ 26 công và không có khoản điều chỉnh ngoài mô tả. [Mã kiểm thử](05_KIEM_THU/53_thuong_chuyen_can.test.mjs) · [Kết quả chạy](docs/qa-20261217/bonus.txt).

| Ca | Dữ liệu | Mong đợi | Tự động |
|---|---|---|---|
| PAY-01 | Trễ 5 phút trong 3 ngày tháng 10 và 2 ngày tháng 11 | grace và each20 nhận 500.000 đồng. period20 nhận 0 vì tổng 25 phút | Đạt |
| PAY-02 | Mức chuyên cần bằng 0, thưởng tay 120.000 đồng | Chuyên cần 0, tổng thưởng 120.000 đồng | Đạt |

Kiểm thử thủ công có thể dùng cùng dữ liệu trên bản demo và đối chiếu từng dòng phiếu lương. Chưa ký nghiệm thu thủ công. Không áp dụng thay đổi cấu hình lên bảng lương thực.

## Quan hệ dữ liệu cốt lõi

Trích từ [khóa ngoại PostgreSQL](02_CO_SO_DU_LIEU/schema/007_foreign_keys.sql).

```mermaid
erDiagram
    hrp_employees ||--o{ hrp_contracts : employee_id
    hrp_employees ||--o{ hrp_attendance : employee_id
    hrp_employees ||--o{ hrp_leave : employee_id
    hrp_employees ||--o{ hrp_payslips : employee_id
```

[User story](01_TAI_LIEU/Word/UserStory.docx) · [Yêu cầu](docs/SRS_SUMMARY.md) · [Mô hình nghiệp vụ](01_TAI_LIEU/Word/Mo_hinh_hoa.docx) · [Ma trận](docs/TRACEABILITY_MATRIX.md) · [Báo cáo lỗi](docs/DEFECT_REPORT.md) · [CI](.github/workflows/ci.yml)

## Chạy lại phần đã bổ sung

Từ thư mục gốc trên Bash sau khi cài thư viện theo README, dùng `node --test 05_KIEM_THU/{48,49,50,53}*.test.mjs`. Để chạy thêm 54 nhóm gồm ma trận trình duyệt, cài thư viện bằng `npm ci --prefix 05_KIEM_THU/browser` rồi chạy `HRP_QA_BROWSER=1 HRP_CHROME_PATH=/usr/bin/google-chrome npm run test:realdb`. Điều chỉnh đường dẫn Chrome theo máy.

[Báo cáo 54 nhóm](docs/qa-20261217/database.json) · [15 tài khoản](docs/qa-20261217/browser.json) · [35 tổ hợp](docs/qa-20261217/devices.json)
