# Báo cáo kiểm thử – HRPayroll 1.1 (17/12/2026)

| Bộ | Baseline (bản nhận được) | Sau hoàn thiện | Minh chứng |
|---|---|---|---|
| Kiểm thử offline (mock API) | 27/52 file đạt | **45/53** (thêm `53_thuong_chuyen_can`) | `evidence/offline-tests-{baseline,after}.txt` |
| PostgreSQL 17 thật (embedded) – 52 ca | Chưa từng chạy được trên Linux theo ghi chú RC7 (gói node_modules Windows) | **46/52** | `evidence/realdb-postgresql17-final.txt` |
| Cloudflare Worker (workerd) + Hyperdrive local + PostgreSQL thật | – | **10/10** | `evidence/cloudflare-local-e2e.json` |
| Giao diện thật qua Worker (5 màn × 2 kích thước) | tràn ngang 657 px (Nhân sự, mobile) | 0 px, 0 lỗi trang | như trên + `screenshots/` |
| TypeScript + build frontend | Build lỗi trên Linux (ghi chú bản sửa) | Đạt | – |
| npm audit | frontend 1 high + 1 moderate | 0 | – |

## Ca còn lỗi (mở, có lý do)
18 (#20 phân công OT trùng), 31 (chấm công đồng hồ giả – OT gắn phân công), 39 (cảnh báo giới hạn OT theo chế độ), 40 (chuỗi duyệt đơn), 42 (lệnh sản xuất/ngày lễ), 44 (#4 tính lại quỹ phép, #10 xin nghỉ ngày chưa xếp ca), 49 (giới hạn OT công ty), 50 (xem trước phân công). Nguyên nhân chung đã xác định: quy tắc "phân công OT cần hợp đồng còn hiệu lực" được thêm trong PATCH_HOP_DONG nhưng dữ liệu kiểm thử tối giản (`history:false`) không có hợp đồng; vài ca còn lại cần chủ nghiệp vụ xác nhận kỳ vọng. Không sửa test cho "xanh" khi chưa rõ nghiệp vụ.

## Chưa chạy
- Playwright 15 tài khoản của dự án (`05_KIEM_THU/browser`): không tải được Chromium của Playwright; đã thay bằng kiểm tra giao diện bằng Chrome hệ thống qua Worker.
- Mutation testing (111 đột biến, ~30 phút) – NOT RUN trong đợt này.
- Thiết bị FaceID/vân tay/GPS thật – chỉ có chế độ mô phỏng.
