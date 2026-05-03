# 🔐 Hướng Dẫn Cấu Hình Credentials cho n8n Email AI Agent

Để hệ thống Email AI Agent hoạt động trơn tru, n8n cần kết nối với các dịch vụ bên ngoài (Gmail, OpenAI, Telegram, và Laravel Backend). 

Bạn vui lòng thực hiện tuần tự các bước cấu hình dưới đây trong giao diện n8n (http://localhost:5678).

---

## 1. Cấu hình Gmail OAuth2 (`gmailOAuth2`)

Đây là credential phức tạp nhất vì yêu cầu tạo ứng dụng trên Google Cloud.

### Bước 1.1: Lấy thông tin OAuth2 từ Google Cloud
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/).
2. Tạo một Project mới (ví dụ: `Email AI Agent`).
3. Chuyển đến menu **APIs & Services > Library**, tìm kiếm **Gmail API** và nhấn **Enable**.
4. Chuyển đến **OAuth consent screen**:
   - Chọn User Type là **External** (hoặc Internal nếu bạn dùng Google Workspace).
   - Điền App name, User support email và Developer contact email.
   - Ở phần Scopes, bạn KHÔNG cần thêm scope thủ công (n8n sẽ tự xử lý).
   - Thêm email của bạn vào danh sách **Test users** (Rất quan trọng nếu app đang ở chế độ Testing).
5. Chuyển đến **Credentials**:
   - Click **Create Credentials** > **OAuth client ID**.
   - Application type: Chọn **Web application**.
   - Authorized redirect URIs: Điền chính xác `http://localhost:5678/rest/oauth2-credential/callback`.
   - Nhấn **Create**. Bạn sẽ nhận được `Client ID` và `Client Secret`.

### Bước 1.2: Thêm vào n8n
1. Mở n8n (http://localhost:5678), vào mục **Credentials** (menu bên trái) > **Add Credential**.
2. Tìm kiếm **Gmail API** và chọn loại **OAuth2**.
3. Điền các thông tin:
   - **Client ID**: Lấy từ bước 1.1.
   - **Client Secret**: Lấy từ bước 1.1.
4. Nhấn **Sign in with Google**. Sẽ có một cửa sổ bật lên yêu cầu bạn đăng nhập và cấp quyền. Hãy cho phép tất cả các quyền đọc Gmail.
5. Khi hoàn tất, nhấn **Save** và đảm bảo credential được hiển thị là "Connected".

---

## 2. Cấu hình OpenAI API (`openAiApi`)

Đây là "bộ não" phân tích nội dung và rút trích thông tin.

1. Truy cập [OpenAI Platform](https://platform.openai.com/api-keys).
2. Nhấn **Create new secret key** (ví dụ tên là `n8n Email Agent`).
3. Copy đoạn mã bắt đầu bằng `sk-...`.
4. Mở n8n > **Credentials** > **Add Credential**.
5. Tìm kiếm **OpenAI**.
6. Dán `sk-...` vào ô **API Key**.
7. Nhấn **Save**.

---

## 3. Cấu hình Telegram Bot (`telegramApi`)

Dùng để gửi cảnh báo khẩn cấp và báo cáo hàng ngày (Daily Digest).

1. Mở ứng dụng Telegram, tìm kiếm con bot `@BotFather`.
2. Gõ lệnh `/newbot` và làm theo hướng dẫn để tạo tên cho bot và lấy username.
3. BotFather sẽ trả về một chuỗi token (ví dụ: `123456789:ABCDefghIJKLmnop...`).
4. Mở n8n > **Credentials** > **Add Credential**.
5. Tìm kiếm **Telegram API**.
6. Dán token từ BotFather vào ô **Access Token**.
7. Nhấn **Save**.

*Lưu ý: Bạn cũng cần biết `TELEGRAM_CHAT_ID` của bạn để điền vào `.env`. Bạn có thể chat với `@userinfobot` trên Telegram để lấy ID của chính mình, sau đó khai báo biến này vào file `.env` ở project root và restart n8n.*

---

## 4. Cấu hình HTTP Header Auth (`httpHeaderAuth` hoặc `LARAVEL_API_TOKEN`)

Đây là phương thức bảo mật nội bộ để n8n gửi dữ liệu an toàn về Laravel Backend. Do project Laravel yêu cầu bảo mật API, chúng ta cần cấp phát Sanctum token.

### Bước 4.1: Tạo token từ Laravel
Vì Laravel đang chạy trong Docker container tên là `ea_laravel`, bạn mở terminal tại thư mục gốc và chạy các lệnh sau:

```bash
# 1. Vào bash của container Laravel
docker exec -it ea_laravel bash

# 2. Tạo một User admin nếu database trống (chạy qua Tinker)
php artisan tinker

# 3. Gõ lần lượt các lệnh sau vào Tinker:
$user = App\Models\User::firstOrCreate(
    ['email' => 'n8n@agent.local'],
    ['name' => 'n8n System', 'password' => bcrypt('password')]
);
$token = $user->createToken('n8n-token')->plainTextToken;
echo $token;
```
Hãy copy đoạn token vừa in ra (ví dụ: `1|abcxyz123...`). Nhấn `Ctrl+C` hoặc gõ `exit` để thoát Tinker và container.

### Bước 4.2: Cấu hình biến môi trường
1. Dán token vừa lấy vào file `.env` của thư mục gốc:
```env
LARAVEL_API_TOKEN=1|abcxyz123...
```
2. Khởi động lại n8n để n8n nhận diện biến môi trường mới:
```bash
docker-compose restart n8n
```

---

## 🚀 Hoàn Tất

Sau khi cấu hình đủ 4 Credentials trên và khởi động lại n8n:
- Quay trở lại danh sách Workflows.
- Mở **01 — Email Intake Agent** và **02 — Daily Digest Agent**.
- Đảm bảo trong mỗi Node (Gmail, OpenAI, Telegram), bạn chọn đúng credential vừa tạo trong dropdown "Credential to connect with".
- Gạt nút **Active** (ở góc trên bên phải) để bật các workflows này chạy tự động dưới nền.

Chúc mừng bạn đã thiết lập xong 100% hệ thống Email AI Agent! 🎉
