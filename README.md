# Email AI Agent

Hệ thống phân tích email tự động sử dụng AI, với kiến trúc **n8n-first**.

## Kiến trúc

```
Gmail → n8n (GPT-4o phân tích) → Laravel (lưu MySQL) → Telegram (thông báo)
```

- **n8n** = Brain — mọi logic AI, routing, scheduling nằm ở đây
- **Laravel** = Storage — chỉ nhận data từ n8n, lưu MySQL, trả cho frontend
- **MySQL** = Database
- **Telegram** = Kênh thông báo

## Quick Start

```bash
docker-compose up -d --build
```

Sau khi chạy, truy cập:
- **Laravel API:** http://localhost:8000/api/emails
- **n8n Dashboard:** http://localhost:5678 (admin / admin123)

## Cấu hình n8n

1. Mở n8n → Import 2 workflow từ thư mục `n8n-workflows/`
2. Tạo 4 Credentials:
   - Gmail OAuth2
   - OpenAI API Key
   - Telegram Bot Token
   - (Optional) HTTP Header Auth cho Laravel
3. Set Environment Variables trong n8n:
   - `LARAVEL_API_URL=http://ea_nginx`
   - `TELEGRAM_CHAT_ID=your_chat_id`
4. Activate cả 2 workflows

## API Endpoints

| Method | Endpoint | Mô tả |
|--------|----------|-------|
| POST | /api/emails | Lưu email (từ n8n) |
| GET | /api/emails | List + filter |
| GET | /api/emails/daily-digest | Tổng hợp theo ngày |
| PATCH | /api/emails/{id}/done | Đánh dấu xong |
