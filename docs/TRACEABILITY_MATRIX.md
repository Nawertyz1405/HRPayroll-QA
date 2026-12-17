# Ma trận truy vết – HRPayroll 1.1
Danh sách yêu cầu đầy đủ: `SRS_SUMMARY.md` (trích SRS.docx). Ánh xạ nhóm yêu cầu → mã → kiểm thử → kết quả 1.1:

| Nhóm SRS | Mã chính | Kiểm thử | Kết quả |
|---|---|---|---|
| FR-SEC-01..03 (tài khoản, RBAC, audit) | routes/accounts, auth.mjs | 04, 04a (88 ca), 14, 20, 35; DB G01/G02/G08; CF02–CF06 | Đạt |
| FR-HR-01..03 (hồ sơ, hợp đồng, cảnh báo) | routes/employees, contracts, contract-sync | 28, 32, 41, 45_rc3, RC6_contract_sync | Đạt; 40/42 mở (H-11) |
| FR-ATT-01..07 (chấm công, khớp ca, đi muộn) | routes/attendance, calculations | 26, 30, 45_demo_late; DB G03; CF07 | Đạt; 31 mở |
| FR-SHF-01..06 (ca kíp, đổi ca) | routes/shifts | 26, 42 | Một phần (42 mở) |
| FR-REQ-01..03 (đơn từ, duyệt) | routes/leave, approval.mjs | 21, 33, 40; DB G04 | Đạt; 40 mở |
| FR-OT-01..03 (OT văn phòng/sản xuất, duyệt) | routes/overtime, production | 36, 37, 38; DB G07 | Đạt; 18/39/49/50 mở |
| FR-TMS-01..04 (xác nhận, khóa sổ, quỹ phép) | attendance periods, leave balance | 13, 27, 30; DB G05 | Đạt; 44 mở |
| FR-PAY-01..08 (tính, duyệt, phát hành, phiếu lương, thưởng) | payroll.mjs, routes/payroll, payslip | 02, 05, 11, 12, 13, 16, 17, 25, 27, 43, 47, 52, 53 (thưởng chuyên cần); DB G06 | **Đạt (H-01 đã sửa)** |
| FR-REP-01..02 (dashboard, xuất) | routes/reports | 33, 47 | Đạt |
| FR-INT-01 (đồng bộ máy chấm công) | device-sim.mjs | 31 | Chỉ mô phỏng – chưa có thiết bị |
| FR-INT-02 (API mở cho kế toán) | xuất CSV | 47 | Một phần (CSV, chưa có API tích hợp riêng) |
| FR-NOT-01 (thông báo) | cảnh báo trong ứng dụng | 40 | Một phần (không có email/SMS) |
| NFR bảo mật/hiệu năng | – | 20, DB08, CF | Đạt; Free CPU không đủ (ARCHITECTURE §4) |
