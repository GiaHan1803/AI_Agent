# 🧪 Hướng Dẫn Chạy Thử & Test Hệ Thống (Testing Guide)

Sau khi bạn đã hoàn tất cấu hình Credentials (xem `N8N_CREDENTIALS_SETUP.md`), đây là quy trình 3 giai đoạn để test và xác nhận hệ thống **Email AI Agent** của bạn hoạt động hoàn hảo 100%.

---

## GIAI ĐOẠN 1: Kiểm tra API Backend (Laravel) độc lập

Trước khi chạy n8n, hãy chắc chắn rằng Backend của bạn đã sẵn sàng nhận và trả dữ liệu.

**Bước 1: Lấy Token**
Nếu bạn chưa tạo token, hãy chạy lệnh tạo user và lấy Sanctum token (như hướng dẫn trong file cấu hình Credentials). Giả sử token của bạn là `1|abcxyz...`.

**Bước 2: Test API Lưu Email (`POST /api/emails`)**
Mở Terminal của bạn (ở máy host) và chạy lệnh cURL sau (nhớ thay `<TOKEN_CUA_BAN>`):

```bash
curl -X POST http://localhost:8000/api/emails \
-H "Authorization: Bearer <TOKEN_CUA_BAN>" \
-H "Content-Type: application/json" \
-H "Accept: application/json" \
-d '{
  "email_id": "test-email-001",
  "subject": "Email khẩn cấp: Lỗi Server",
  "from_address": "boss@company.com",
  "summary": "Server sập, cần fix ngay.",
  "priority": "URGENT",
  "category": "work",
  "sentiment": "negative",
  "key_points": ["Server không phản hồi", "Khách hàng đang than phiền"],
  "action_required": "Khởi động lại server",
  "deadline": "Hôm nay"
}'
```
✅ **Kỳ vọng:** Trả về HTTP 201 Created cùng chuỗi JSON chứa thông tin email vừa lưu.

**Bước 3: Test API Daily Digest (`GET /api/emails/daily-digest`)**
```bash
curl -X GET http://localhost:8000/api/emails/daily-digest \
-H "Authorization: Bearer <TOKEN_CUA_BAN>" \
-H "Accept: application/json"
```
✅ **Kỳ vọng:** Trả về JSON chia theo các nhóm: `urgent`, `normal`, `fyi`, và `total`. Bạn sẽ thấy cái email "test-email-001" nằm trong mảng `urgent`.

---

## GIAI ĐOẠN 2: Test n8n Workflows thủ công (Manual Run)

Trở lại giao diện n8n (http://localhost:5678). Đừng bật Active workflows vội, chúng ta sẽ test thủ công.

### 2.1 Test Workflow: 01 — Email Intake Agent
1. Mở tab trình duyệt Gmail của bạn, lấy một tài khoản khác gửi **2 email** vào tài khoản Gmail đang kết nối với n8n:
   - **Email 1 (Khẩn cấp):** Tiêu đề: `URGENT: Cần báo cáo doanh thu ngay`. Nội dung: `Gửi tôi báo cáo tháng này trước 5h chiều nay nhé!`.
   - **Email 2 (Bình thường):** Tiêu đề: `Xác nhận đăng ký khóa học`. Nội dung: `Cảm ơn bạn đã đăng ký. Khóa học sẽ bắt đầu vào tuần sau.`.
2. Mở workflow `01 — Email Intake Agent` trên n8n.
3. Bấm nút **"Test workflow"** (nút màu xanh ở dưới cùng).
4. Quan sát dòng chảy dữ liệu:
   - Node **Gmail Trigger** kéo về 2 email chưa đọc.
   - Node **AI Agent Core** gửi data lên OpenAI và trả về JSON phân loại. Click đúp vào Node này để xem AI đã tóm tắt và đánh giá Priority (URGENT/NORMAL) chính xác chưa.
   - Node **Save to Laravel** sẽ có dấu tick màu xanh (nghĩa là lưu DB thành công).
   - Node **IF Route by Priority**: Luồng sẽ tách làm 2. Email 1 (URGENT) sẽ rẽ nhánh `true` và chạy tới Telegram, Email 2 sẽ rẽ nhánh `false` và dừng lại.
5. Mở ứng dụng Telegram của bạn: Bạn phải nhận được **1 tin nhắn cảnh báo** màu đỏ 🚨 cho Email 1.

### 2.2 Test Workflow: 02 — Daily Digest Agent
1. Mở workflow `02 — Daily Digest Agent`.
2. Do trigger của node này là "Chạy lúc 7h sáng", để test thủ công, bạn bấm nút **"Test workflow"**.
3. Node **Fetch Digest from Laravel** sẽ kéo dữ liệu về.
4. Mở ứng dụng Telegram: Bạn sẽ nhận được báo cáo tổng hợp: `📊 Tổng: 3 email (gồm cả email CURL bạn tự tạo ở Giai đoạn 1)`. Trong đó liệt kê rõ email nào Urgent, email nào Normal.

---

## GIAI ĐOẠN 3: End-to-End Live Test (Chạy thực tế)

Sau khi Giai đoạn 1 và 2 đều vượt qua hoàn hảo. Bạn bắt đầu cho hệ thống chạy tự động ngầm.

1. Tại n8n, góc trên cùng bên phải của mỗi Workflow, gạt công tắc từ `Inactive` sang **`Active`**.
2. Thoát khỏi n8n. Đóng tab trình duyệt.
3. Dùng điện thoại gửi một email với tiêu đề: `Server production bị down!`.
4. **Không làm gì cả**, đi pha một ly cà phê. Chờ tối đa 5 phút (vì cronjob Gmail Trigger quét 5 phút/lần).
5. Điện thoại bạn sẽ rung lên báo tin nhắn Telegram từ Bot:
   `🚨 EMAIL KHẨN CẤP ... Server production bị down! ...`

**Chúc mừng! Hệ thống Email AI Agent "xịn xò" của bạn đã hoạt động hoàn toàn tự động.**
