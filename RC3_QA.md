# RC3 – sửa lỗi báo sau RC2
- Tìm kiếm toàn bộ hợp đồng theo số HĐ, mã/tên NV; nút Xử lý lọc đúng số HĐ.
- Modal chấm dứt, lỗi hiển thị trong modal, reset ước tính; lương chuyển chính thức nhập mới; hiển thị HĐ kế tiếp và chặn chuyển trùng trong API.
- Hồ sơ đọc mức lương/hình thức theo hợp đồng hiệu lực; chưa có tác vụ đồng bộ vật lý toàn DB.
- Cảnh báo bỏ mốc báo trước 15 ngày áp dụng chung, bỏ cảnh báo hợp đồng tương lai, mở rộng cột; đơn vị tiếng Việt.
- Seed bổ sung lý do chấm dứt cho hồ sơ mẫu; không sửa database đóng gói, chưa đối soát 200 nhân viên trên PostgreSQL.
- TypeScript PASS; test 40: 10/10; payroll regression 5/5. Xem log search. Build Linux không chạy do dependency Windows/Rollup Linux thiếu. Đã bỏ index build cũ để buộc build lại trên Windows. Chưa kiểm thử browser, PostgreSQL, Netlify/Supabase; chưa nghiệm thu luật, thuế/BH giữa kỳ hoặc đồng bộ trạng thái nghỉ việc.
