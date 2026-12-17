# Bản chỉnh hợp đồng và phiếu lương
- Contracts: ẩn form mặc định; mở form theo dòng hợp đồng, giữ kiểm tra chồng lấn phía API; lịch sử lọc theo mã; giữ gia hạn và chấm dứt. Chuyển chính thức lập hợp đồng kế tiếp sau thử việc. Không hỗ trợ thay thế giữa kỳ tự động.
- Phiếu lương: ưu tiên snapshot lịch sử; nếu thiếu, API trả thông tin hồ sơ hiện tại và giao diện ghi rõ nguồn. Không suy diễn lịch sử hoặc sửa số tiền đã phát hành. PDF/In dùng cùng nội dung.
- Không sửa dữ liệu PostgreSQL gốc, không reset, không đổi chính sách. Thực tập vẫn bị backend chặn theo cấu hình gốc (chưa có chính sách được kiểm chứng).
- Kiểm tra TypeScript và cú pháp 2 API thành công; hồi quy tính lương 5/5. Build Linux bị thiếu Rollup native Linux vì gói gốc chứa dependency Windows. Chưa kiểm thử PostgreSQL thật/UI/Netlify.
- Chạy trên Windows: npm ci; npm ci --prefix 04_FRONTEND_WEB; npm run build; npm start. Không chạy reset:local. Netlify: npx netlify link; npx netlify deploy --prod --no-build sau build thành công. Giữ cấu hình Supabase hiện có; hai DB độc lập không tự đồng bộ dữ liệu phát sinh.
