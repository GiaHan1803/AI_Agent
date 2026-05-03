# 🚀 Hướng Dẫn Khởi Chạy Toàn Bộ Dự Án (Start-to-Finish)

Tài liệu này hướng dẫn cách khởi động lại toàn bộ dự án **Email AI Agent** từ đầu (rất hữu ích khi bạn khởi động lại máy tính, hoặc clone code sang máy mới).

---

## BƯỚC 1: Khởi động hệ thống Docker (Core)
Dự án được đóng gói 100% bằng Docker Compose. Tất cả 5 thành phần (MySQL, Laravel, Nginx, n8n, Frontend) đều nằm gọn trong một lệnh duy nhất.

Mở Terminal tại thư mục gốc của dự án (`D:\Desktop\N8nProject`) và chạy:
```bash
docker-compose up -d --build
```
> *Lưu ý: Flag `-d` giúp hệ thống chạy ngầm. Quá trình này có thể mất 1-2 phút tùy tốc độ mạng.*

Bạn có thể kiểm tra trạng thái các container bằng lệnh:
```bash
docker ps
```
Đảm bảo bạn thấy 5 container đang có trạng thái `Up`: `ea_frontend`, `ea_n8n`, `ea_nginx`, `ea_laravel`, `ea_mysql`.

---

## BƯỚC 2: Cập nhật Cơ sở dữ liệu (Database)
Nếu đây là lần đầu chạy trên máy mới, bạn cần tạo các bảng trong MySQL và nạp dữ liệu mẫu (để Frontend có cái hiển thị).

Chạy lệnh sau (nó sẽ thực hiện bên trong container Laravel):
```bash
docker exec ea_laravel php artisan migrate:fresh --seed
```
*Lệnh này sẽ xóa sạch DB cũ, tạo lại cấu trúc bảng mới tinh và bơm 4 email giả lập vào để test UI.*

---

## BƯỚC 3: Truy cập Hệ Sinh Thái
Hệ thống lúc này đã hoàn toàn "sống". Bạn có thể mở trình duyệt và truy cập 3 cánh cửa sau:

### 1. 🖥️ Frontend Dashboard (Quản lý Email)
👉 **Truy cập:** `http://localhost:5174`
*Đây là giao diện người dùng React (UI Glassmorphism), nơi bạn sẽ theo dõi thống kê và đọc nội dung các email đã được AI phân loại.*

### 2. 🧠 Hệ thống AI (n8n Workflow)
👉 **Truy cập:** `http://localhost:5678`
*Đây là "bộ não" của hệ thống.*
- Lần đầu tiên truy cập: Bạn sẽ được yêu cầu tạo tài khoản Owner (Tên, Email, Mật khẩu).
- Sau khi vào trong:
  - Nếu workflows trống, hãy Import 2 file JSON (`01_email_intake_agent.json` và `02_daily_digest_agent.json`) trong thư mục `n8n-workflows/`.
  - Cấu hình Credentials theo hướng dẫn tại file `docs/N8N_CREDENTIALS_SETUP.md`.
  - Gạt công tắc sang **Active** để AI bắt đầu lắng nghe email thật của bạn!

### 3. ⚙️ Backend API (Laravel)
👉 **Truy cập:** `http://localhost:8000/api/emails`
*(Không cần giao diện, chỉ trả về JSON. Frontend và n8n sẽ tự động giao tiếp ngầm qua cổng này).*

---

## BƯỚC 4: Tắt hệ thống (Khi không dùng)
Để tiết kiệm RAM khi không làm việc với dự án, bạn có thể tắt toàn bộ hệ thống đi bằng lệnh:
```bash
docker-compose down
```
> *Đừng lo, lệnh này chỉ tắt các container. Dữ liệu MySQL và Workflows n8n của bạn đã được map ra Volumes cứng (`mysql_data` và `n8n_data`), nên lần sau bật lên (`docker-compose up -d`) mọi thứ vẫn còn y nguyên.*

---
🎉 **Tóm tắt quy trình hoàn hảo:**
`docker-compose up -d` ➡️ Thiết lập n8n (Credentials) ➡️ Bật Active ➡️ Xem Frontend. Mọi thứ tự động hoàn toàn!
