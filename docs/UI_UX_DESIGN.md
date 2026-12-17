# UI/UX – HRPayroll 1.1

## Đánh giá bản cũ
Màn đăng nhập nền gradient xanh dương nhiều lớp + sóng trang trí; sidebar và banner tổng quan gradient xanh; huy hiệu tím/chàm – đúng kiểu "giao diện AI mặc định" mà yêu cầu loại bỏ. Trang Nhân sự tràn ngang 657 px trên điện thoại. Tải font từ Google.

## Thiết kế mới (giữ bố cục đã được duyệt, chỉ đổi hệ màu)
| Token | Giá trị | Dùng cho | Tương phản |
|---|---|---|---|
| ink | `#1c1f1d` | Sidebar, chữ chính | – |
| pine-600 / 700 | `#2a6e4f` / `#225a41` | Nút chính, liên kết, trạng thái chọn | trắng trên 600: 5,9:1; chữ 700 trên trắng: 7,6:1 |
| pine-900 | `#173b2c` | Banner tổng quan, nền đăng nhập (màu phẳng) | chữ trắng 11:1 |
| ochre-600 / 700 | `#8f641a` / `#714f17` | Nhóm phụ (thay tím/chàm) | 5,3:1 / 7,9:1 |
| surface | `#f5f5f2` | Nền ứng dụng | – |
- Toàn bộ gradient đã bỏ (`index.css`: 0 `gradient`; TSX: 0 `bg-gradient`).
- Các thang `blue/sky/indigo/violet/purple` của Tailwind được ánh xạ sang token trong `tailwind.config.js`, nên mọi class cũ tự theo hệ màu mới.
- Tràn ngang: 0 px trên 5 màn hình × 2 kích thước (1440 và 390 px), 0 lỗi trang (`evidence/cloudflare-local-e2e.json`).
Ảnh: `docs/screenshots/before/*.png`, `docs/screenshots/after/*.png`.
