# RC6 – hai nghiệp vụ yêu cầu
- Đồng bộ hồ sơ DB bằng transaction, khóa dòng và audit khi API xác thực hoặc tác vụ Netlify chạy. Không thay đổi hợp đồng cũ; không kích hoạt hợp đồng đã hủy. Không có tác vụ chạy liên tục khi local tắt.
- Quyết toán phép/trợ cấp đưa vào kỳ lương thường, snapshot riêng và chi tiết giao diện kế toán. Dùng chính sách thuế/bảo hiểm hiện có; giả định khoản phép và trợ cấp trong mức miễn thuế. Cần xác minh pháp lý và thời gian BHTN thực đóng, lý do nghỉ, hạn thanh toán trước sử dụng thực tế. Chưa hỗ trợ đầy đủ trường hợp mất việc hoặc các khoản thỏa thuận riêng.
- Test mới 3/3; test công thức quyết toán 2/2; hồi quy kỳ công 12/14; nghiệp vụ mở rộng 1/6. Chưa xác định lỗi hồi quy có sẵn hay phát sinh. Chưa chạy PostgreSQL thật, build UI, E2E, đối soát 200 nhân viên. Không phải bản FINAL nghiệm thu.
- Không thay đổi seed, database dump, tài khoản hoặc phiếu lương đã phát hành. Không chạy migration hay reset database.
