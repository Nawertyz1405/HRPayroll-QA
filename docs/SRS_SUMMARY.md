# Tóm tắt SRS (trích từ 01_TAI_LIEU/Word/SRS.docx)

Nguồn chuẩn là `01_TAI_LIEU/Word/SRS.docx`. Bảng dưới đây được trích tự động để làm cơ sở cho ma trận truy vết.

| ID | Yêu cầu | Ưu tiên |
|---|---|---|
| BR-01 | Mỗi nhân viên có một mã nhân viên duy nhất. | Must |
| BR-02 | Nhân viên đã nghỉ việc/không còn trạng thái làm việc hợp lệ không được phát sinh chấm công mới. | Must |
| BR-03 | Giờ hành chính Khối Văn phòng: 08:00–17:30. | Must |
| BR-04 | 08:01–08:05 là khoảng ân hạn; tối đa 3 lần/tháng. | Must |
| BR-05 | 08:06–08:30: đi muộn Mức 1, phạt 30.000đ/lần. | Must |
| BR-06 | 08:31–09:30: đi muộn Mức 2, trừ 0,25 ngày công. | Must |
| BR-07 | Sau 09:30: vắng sáng không phép, trừ 0,5 ngày công, trừ khi có giải trình được duyệt. | Must |
| BR-08 | Số phút đi muộn/về sớm phải được lưu. | Must |
| BR-09 | Ca sản xuất: Ca 1 06:00–14:00; Ca 2 14:00–22:00; Ca 3 22:00–06:00. | Must |
| BR-10 | Nghỉ giữa ca: 30 phút ở Ca 1, Ca 2; 45 phút ở Ca 3. | Must |
| BR-11 | Ca 3 được tính 1,0 công và phụ cấp ca đêm 30%. | Must |
| BR-12 | Quản đốc lập lịch theo mô hình 3 ca 4 kíp; không cho phép lịch ca trùng thời gian. | Must |
| BR-13 | Đơn đổi ca phải được gửi trước giờ bắt đầu ca tối thiểu 12 giờ. | Must |
| BR-14 | Chỉ ca đổi đã được Quản đốc duyệt mới được đồng bộ lên thiết bị; đơn chưa duyệt/từ chối giữ ca cũ. | Must |
| BR-15 | OT Khối Văn phòng được bóc tách từ 18:01, tính theo block tròn 30 phút, hệ số 1,5x. | Must |
| BR-16 | OT Khối Sản xuất chỉ phát sinh khi check-out sau giờ tan ca từ 45 phút và có lệnh sản xuất hợp lệ. | Must |
| BR-17 | OT ở trạng thái Chờ duyệt; chỉ OT Đã duyệt mới được tính tiền. | Must |
| BR-18 | Nghỉ phép, nghỉ ốm, nghỉ việc riêng phải được phân biệt; nghỉ phép năm chỉ được duyệt khi đủ quỹ phép. | Must |
| BR-19 | Trưởng phòng/Quản đốc chỉ được xử lý dữ liệu trong phạm vi quản lý được phân quyền. | Must |
| BR-20 | Quản lý xác nhận bảng công trước khi HR khóa sổ. | Must |
| BR-21 | HR đối soát và khóa bảng công vào ngày 25 hàng tháng; sau khóa không được sửa dữ liệu công. | Must |
| BR-22 | Kế toán chỉ được chạy tính lương từ dữ liệu công đã khóa. | Must |
| BR-23 | Lương thực nhận = Lương cơ bản + OT đã duyệt + Phụ cấp + Thưởng (nếu có) − BHXH − Thuế TNCN − Phạt. | Must |
| BR-24 | Lương thực nhận không được âm; hệ thống phải cảnh báo và không cho chốt nếu kết quả âm. | Must |
| BR-25 | Bảng lương phải được Ban Giám đốc duyệt trước khi phát hành e-Payslip. | Must |
| BR-26 | Người lao động chỉ xem dữ liệu công/lương của mình; dữ liệu khác phải tuân theo RBAC. | Must |
| BR-27 | Các thao tác quan trọng phải được lưu Audit Log; Audit Log không được sửa/xóa. | Must |
| BR-28 | Hệ thống cảnh báo HĐLĐ sắp hết hạn trước 30 ngày. | Should |
| BR-29 | Báo cáo phải dùng dữ liệu đã được xác nhận/khóa phù hợp với loại báo cáo. | Must |
| BR-30 | Các tham số BHXH, thuế TNCN, hệ số OT và chính sách tính lương phải được cấu hình linh hoạt, không hard-code trong hệ thống. | Must |
| FR-SEC-01 | Admin có thể thêm, sửa, khóa/mở khóa tài khoản người dùng. | Must |
| FR-SEC-02 | Hệ thống phân quyền RBAC theo vai trò và phạm vi dữ liệu; từ chối truy cập ngoài quyền. | Must |
| FR-SEC-03 | Hệ thống ghi Audit Log cho chỉnh sửa công, phê duyệt, khóa sổ, duyệt lương và thay đổi phân quyền. | Must |
| FR-HR-01 | HR quản lý thông tin nhân viên, phòng ban, chức vụ, khối làm việc và trạng thái làm việc. | Must |
| FR-HR-02 | HR quản lý HĐLĐ: loại, hiệu lực, ngày bắt đầu/kết thúc, mức lương theo hợp đồng. | Must |
| FR-HR-03 | Hệ thống cảnh báo HĐLĐ sắp hết hạn trước 30 ngày. | Should |
| FR-ATT-01 | Ghi nhận check-in/out bằng FaceID/Vân tay cho văn phòng và nhà máy; nhà máy đặt tại cổng xưởng. | Must |
| FR-ATT-02 | Hỗ trợ kênh chấm công Mobile App dùng GPS kết hợp kiểm tra Wi-Fi cho nhân sự văn phòng theo điều kiện doanh nghiệp cấu hình. | Should |
| FR-ATT-03 | Lưu mốc giờ chấm công thực tế theo thời gian thực và trả kết quả thành công/thất bại rõ ràng. | Must |
| FR-ATT-04 | Tự động khớp mốc chấm công với lịch làm việc/ca đã được phân công hoặc đổi ca đã duyệt. | Must |
| FR-ATT-05 | Tự động xác định ngày công, đi muộn, về sớm và áp dụng quy tắc vi phạm tương ứng. | Must |
| FR-ATT-06 | Người lao động tra cứu công theo tháng gồm giờ vào/ra, ca, ngày công, vi phạm và OT. | Must |
| FR-ATT-07 | Khi chấm công thất bại/quên chấm công, hệ thống cung cấp luồng gửi giải trình. | Must |
| FR-SHF-01 | Công nhân xem lịch ca theo ngày/tháng và chỉ xem lịch của mình. | Must |
| FR-SHF-02 | Quản đốc lập lịch theo 3 ca 4 kíp cho công nhân thuộc xưởng quản lý. | Must |
| FR-SHF-03 | Hệ thống kiểm tra và ngăn xung đột lịch ca; không cho sửa lịch thuộc kỳ công đã khóa. | Must |
| FR-SHF-04 | Lịch ca sau khi lưu/duyệt đổi ca được đồng bộ lên máy FaceID/Vân tay và hiển thị cho công nhân. | Must |
| FR-SHF-05 | Công nhân đăng ký đổi ca; hệ thống kiểm tra điều kiện báo trước tối thiểu 12 giờ và xung đột lịch. | Must |
| FR-SHF-06 | Quản đốc duyệt/từ chối đổi ca và lưu người duyệt, thời điểm, trạng thái. | Must |
| FR-REQ-01 | Người lao động gửi đơn giải trình với ngày, loại lý do và nội dung; không cho gửi vào kỳ công đã khóa. | Must |
| FR-REQ-02 | Nhân viên gửi đơn nghỉ với loại nghỉ, thời gian, lý do; hệ thống kiểm tra dữ liệu và quỹ phép. | Must |
| FR-REQ-03 | Trưởng phòng/Quản đốc duyệt/từ chối đơn thuộc phạm vi quản lý; khi duyệt cập nhật công/quỹ phép tương ứng. | Must |
| FR-OT-01 | Tự động bóc tách OT Khối Văn phòng từ 18:01, theo block 30 phút, hệ số 1,5x. | Must |
| FR-OT-02 | Tự động tạo OT Khối Sản xuất khi check-out trễ ≥45 phút và có lệnh sản xuất hợp lệ. | Must |
| FR-OT-03 | Quản lý xem, duyệt/từ chối OT; chỉ OT đã duyệt được dùng để tính lương. | Must |
| FR-TMS-01 | Quản lý xem chi tiết và xác nhận bảng công trước thời điểm HR khóa; cảnh báo nếu còn đơn/OT chờ duyệt. | Must |
| FR-TMS-02 | HR xem và xử lý ngoại lệ công; mọi điều chỉnh phải lưu lý do, người sửa, thời điểm. | Must |
| FR-TMS-03 | HR quản lý quỹ phép, số ngày đã dùng/còn lại; hệ thống tự khấu trừ khi đơn nghỉ phép được duyệt. | Must |
| FR-TMS-04 | HR khóa sổ công ngày 25; sau khóa dữ liệu công chuyển trạng thái Đã khóa và không sửa được. | Must |
| FR-PAY-01 | Chỉ cho phép tính lương với dữ liệu công đã khóa. | Must |
| FR-PAY-02 | Tính lương từ mức lương hợp đồng, ngày công, OT đã duyệt, thưởng, phụ cấp, phạt, BHXH và thuế TNCN. | Must |
| FR-PAY-03 | Các tham số BHXH và thuế TNCN phải áp dụng theo cấu hình/quy định doanh nghiệp đang hiệu lực. | Must |
| FR-PAY-04 | Hệ thống hiển thị tổng thu nhập, tổng khấu trừ, lương thực nhận và chặn chốt khi lương thực nhận âm. | Must |
| FR-PAY-05 | Sau khi tính, bảng lương ở trạng thái Chờ duyệt và chưa được phát hành. | Must |
| FR-PAY-06 | Người lao động xem bảng lương/e-Payslip của chính mình theo kỳ lương sau khi phát hành. | Must |
| FR-PAY-07 | Ban Giám đốc duyệt/từ chối bảng lương và ngân sách; chỉ sau duyệt mới phát hành e-Payslip. | Must |
| FR-PAY-08 | HR/Kế toán quản lý thưởng, phụ cấp, khấu trừ theo nhân viên và kỳ lương; hệ thống tự đưa vào bảng lương. | Must |
| FR-REP-01 | Ban Giám đốc xem Dashboard chi phí quỹ lương theo kỳ, phòng ban/khối và so sánh ngân sách. | Should |
| FR-REP-02 | HR/Kế toán tra cứu và xuất bảng công, bảng lương, báo cáo theo phạm vi quyền. | Should |
| FR-INT-01 | Hệ thống đồng bộ dữ liệu với thiết bị chấm công FaceID/Vân tay và đồng bộ lịch ca/quyền cần thiết. | Must |
| FR-INT-02 | Cung cấp khả năng tích hợp qua API mở với phần mềm kế toán MISA/ERP nếu phạm vi triển khai được phê duyệt. | Could |
| FR-NOT-01 | Hệ thống thông báo trạng thái xử lý đơn/OT/đổi ca, cảnh báo trước khóa sổ và cảnh báo HĐLĐ sắp hết hạn cho đúng đối tượng. | Should |
| NFR-PERF-01 | Hiệu năng | Must |
| NFR-PERF-02 | Hiệu năng | Must |
| NFR-PERF-03 | Hiệu năng | Must |
| NFR-USAB-01 | Khả dụng | Should |
| NFR-USAB-02 | Khả dụng | Must |
| NFR-SEC-01 | Bảo mật | Must |
| NFR-SEC-02 | Bảo mật | Must |
| NFR-SEC-03 | Bảo mật/Truy vết | Must |
| NFR-DATA-01 | Toàn vẹn dữ liệu | Must |
| NFR-DATA-02 | Toàn vẹn dữ liệu | Must |
| NFR-PRIV-01 | Riêng tư | Must |
| NFR-INT-01 | Tương thích/Tích hợp | Should |
| NFR-MAINT-01 | Bảo trì/Cấu hình | Must |
| NFR-TEST-01 | Khả kiểm thử | Must |
| NFR-OPS-01 | Tính sẵn sàng & khôi phục | Must |
