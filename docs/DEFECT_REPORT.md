# Báo cáo lỗi – HRPayroll 1.1

Baseline (bản zip nhận được, chạy ngày 17/12/2026): **25/52 file kiểm thử offline thất bại** (`evidence/offline-tests-baseline.txt`).
Sau sửa: **45/53 đạt** (thêm file 53) (`evidence/offline-tests-after.txt`).

| ID | Mức | Mô tả | Nguyên nhân | Xử lý | Trạng thái |
|---|---|---|---|---|---|
| H-01 | **Nghiêm trọng** | Khoản thưởng HR/Kế toán nhập (FR-PAY-08) **bị bỏ khỏi bảng lương**; thưởng chuyên cần 500 000đ cũng không xét điều kiện đi muộn | `payroll.mjs` ghi đè biến `bonus` | Theo quy định chủ dự án xác nhận 17/12/2026: **thưởng = 500 000đ chuyên cần (đủ công chuẩn VÀ không đi muộn; trễ 1–5 phút trong 3 lần ân hạn/tháng không tính) + các khoản thưởng đã nhập + truy lĩnh**. Mức 500 000đ chỉnh được qua `attendance_bonus_amount` trong cấu hình. Phiếu lương tách dòng "Thưởng chuyên cần" và "Thưởng khác"; đối soát chỉ so khoản nhập tay. Test mới `53_thuong_chuyen_can` (8 ca) | Đã sửa |
| H-02 | Cao | Phó phòng (`head2`) không xác nhận công/phân công OT được vì dữ liệu demo không có ủy quyền, trong khi quy tắc yêu cầu ủy quyền | Quy tắc mới, seed cũ | Seed demo tạo ủy quyền thường trực head1→head2 (ghi rõ DEMO); quy tắc giữ nguyên | Đã sửa |
| H-03 | TB | Kiểm thử lỗi thời so với quy tắc RC7 (phân công OT bắt buộc giờ bắt đầu/kết thúc + lý do) | Test không cập nhật | Bổ sung giờ/lý do vào test | Đã sửa |
| H-04 | TB | Kiểm thử mong 401 khi đăng nhập tài khoản bị khóa, mã nguồn trả 403 kèm thông báo (chỉ sau khi đúng mật khẩu – không lộ tài khoản) | Thay đổi UX có chủ đích | Cập nhật test | Đã sửa |
| H-05 | TB | Kiểm thử phụ thuộc ngày chạy: cuối tháng 12 chọn ngày sang năm sau nên lỗi "chưa mở quỹ phép" | Fixture không mở quỹ năm sau | Fixture mở quỹ năm kế tiếp khi chạy trong tháng 12 | Đã sửa |
| H-06 | Cao | Gói zip bàn giao chứa `.du-lieu-local/jwt-secret.txt`, dữ liệu PostgreSQL 103 MB, `node_modules` Windows, `.netlify/state.json` (siteId) | Đóng gói thủ công | Gói mới loại bỏ toàn bộ; `.gitignore` đã có | Đã sửa (khuyến nghị đổi JWT secret nếu file đó từng là secret thật) |
| H-07 | Cao | `react-router` có lỗ hổng (open redirect, ReDoS – GHSA-wrjc-x8rr-h8h6, GHSA-x8j4-g9rr-8j87…) | Phiên bản 6.x | Nâng `react-router-dom` 7.18.8; npm audit 0 | Đã sửa |
| H-08 | TB | Trang Nhân sự tràn ngang 657 px trên điện thoại 390 px | Grid item không `min-w-0` | `grid-cols-[minmax(0,1fr)]`, thanh lọc xuống dòng | Đã sửa |
| H-09 | Thấp | Tải font từ Google Fonts (phụ thuộc bên ngoài, lộ IP người dùng, nháy bố cục) | @import | Bỏ, dùng font hệ thống | Đã sửa |
| H-10 | TB | Giao diện gradient xanh/tím mặc định | Thiết kế cũ | Token mới (UI_UX_DESIGN) | Đã sửa |
| H-11 | TB | 8 file kiểm thử còn lỗi: 18, 31, 39, 40, 42, 44, 49, 50 | Chủ yếu do quy tắc "phân công OT cần hợp đồng còn hiệu lực" (PATCH_HOP_DONG) trong khi dữ liệu kiểm thử tối giản không có hợp đồng; một số ca chờ xác nhận nghiệp vụ (ngày không có lịch ca, cảnh báo giới hạn OT) | Cần quyết định nghiệp vụ / bổ sung fixture hợp đồng cho từng ca | **Mở** |
| H-12 | Thông tin | SRS BR-05 "phạt 30 000đ/lần đi muộn" mâu thuẫn Điều 127 BLLĐ (cấm phạt tiền); mã nguồn chỉ mô phỏng ở môi trường demo | – | Giữ cách làm hiện tại; cần chủ dự án/pháp chế chốt | Mở – nghiệp vụ |
