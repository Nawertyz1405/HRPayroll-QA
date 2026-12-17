# Project Charter – HRPayroll 1.1 (đợt hoàn thiện theo Master Prompt)
| Mục | Nội dung |
|---|---|
| Sản phẩm | Hệ thống nhân sự – chấm công – tính lương cho doanh nghiệp có khối văn phòng và sản xuất (đồ án; không chi trả lương thật khi chính sách thuế/bảo hiểm chưa được người có thẩm quyền xác minh). |
| Mục tiêu đợt này | Kiểm toán và sửa lỗi nghiệp vụ; đưa bộ kiểm thử về trạng thái tin cậy; chuẩn bị chạy trên Cloudflare mà **không làm yếu** bảo đảm nghiệp vụ lương; thiết kế lại giao diện theo token, bỏ gradient; hồ sơ SDLC và nghiệm thu có minh chứng. |
| Database | Một database production duy nhất: PostgreSQL hiện có (Supabase). Không tạo D1 song song (lý do: `ARCHITECTURE.md` §3). |
| Ràng buộc | Không phát sinh chi phí khi chưa duyệt; không chuyển production; không xóa hệ thống Netlify cũ; không nhận mật khẩu/token trong trò chuyện. |
| Bên liên quan | HR, Kế toán, Ban Giám đốc, Trưởng phòng/Quản đốc, Nhân viên/Công nhân, Quản trị. |
| Tài liệu gốc giữ nguyên | `01_TAI_LIEU/` (SRS, User Story, Mô hình hóa .docx; kết quả kiểm thử, hướng dẫn triển khai). |
