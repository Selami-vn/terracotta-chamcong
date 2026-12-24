## Cập nhật 24/12/2026 — kiêm nhiệm nhiều hình thức
- Một hồ sơ nhân sự có thể chọn theo giờ (thời vụ/thực tập) và khoán phòng, mỗi hình thức có bộ phận và đơn giá riêng. Hồ sơ cũ không cần chuyển đổi; một ID, một SĐT, một tài khoản trong giới hạn hoạt động.
- Người kiêm nhiệm chọn hình thức ngay tại màn Chấm công trước khi check in. Ca theo giờ vẫn chọn khung ca; khoán phòng vẫn làm linh hoạt, báo phòng rồi check out. Phải kết thúc ca đang mở trước khi chuyển hình thức.
- Mỗi ca giữ đơn giá tại lúc bắt đầu. Lương của tôi tổng hợp hai nguồn, chỉ cộng khoán đã xác nhận; Bảng lương → Tổng hợp theo người gộp theo ID, có Excel, giữ hai bảng chuyên biệt.
- **Triển khai:** cập nhật quy tắc Realtime Database từ `firebase/database.rules.json` trước khi bật giao diện mới. Không đổi dữ liệu lịch sử, không nới quyền đọc. Không đưa dữ liệu thật vào bản thử.
- Kiểm thử với dữ liệu giả: 07:00–12:00 × 40.000đ/h = 200.000đ; 2 phòng × 45.000đ = 90.000đ (chỉ sau xác nhận); tổng 290.000đ. Quy tắc cũ cho tài khoản chỉ có một hình thức vẫn hoạt động. Chặn ca đang mở ở giao diện và đọc lại máy chủ trước check in; kiểm thử đồng thời trên nhiều thiết bị chưa thực hiện.
