# PROMPT – Rebuild Email AI Agent (n8n-first architecture)

---

## 🎯 CONTEXT (đọc trước khi làm bất cứ điều gì)

Tôi đang build một **Email AI Agent** cá nhân với kiến trúc sau:

- **n8n** = Brain của toàn bộ hệ thống. Mọi logic xử lý, AI reasoning, routing đều nằm ở đây
- **Laravel** = Câm. Chỉ làm 3 việc: nhận data từ n8n, lưu MySQL, trả data cho frontend
- **MySQL** = Storage thuần, không có business logic
- **Telegram** = Output channel chính cho notifications
- **Docker** = Chạy toàn bộ stack (n8n + Laravel + MySQL)

**NGUYÊN TẮC CỨNG – không được vi phạm:**
1. Laravel KHÔNG được chứa bất kỳ AI logic, email parsing, classification nào
2. Laravel KHÔNG gọi OpenAI hay bất kỳ AI API nào
3. Laravel KHÔNG có queue jobs phức tạp – chỉ store và retrieve
4. n8n là nơi DUY NHẤT chứa workflow logic
5. Mỗi n8n workflow phải độc lập, import/export được dưới dạng JSON

---

## 📁 CẤU TRÚC PROJECT CẦN TẠO

```
project-root/
├── docker-compose.yml
├── .env.example
│
├── laravel/                        # Laravel – API only
│   ├── app/
│   │   ├── Http/Controllers/Api/
│   │   │   ├── EmailController.php     # CRUD emails
│   │   │   └── DigestController.php    # Daily digest endpoint
│   │   └── Models/
│   │       └── Email.php
│   ├── database/migrations/
│   │   └── xxxx_create_emails_table.php
│   └── routes/api.php
│
└── n8n-workflows/                  # n8n workflows – toàn bộ logic
    ├── 01_email_intake_agent.json      # Workflow chính
    └── 02_daily_digest_agent.json      # Digest hàng ngày
```

---

## TASK 1 – docker-compose.yml

Tạo file `docker-compose.yml` với 4 services:

```yaml
# Yêu cầu:
# - service: n8n        | image: n8nio/n8n | port: 5678 | volume: n8n_data
# - service: laravel    | build: ./laravel | port: 8000 | depends_on: mysql
# - service: mysql      | image: mysql:8   | port: 3306 | volume: mysql_data
# - service: nginx      | image: nginx:alpine | port: 80 | proxy đến laravel:9000

# Tất cả services cùng network: agent_network
# n8n phải có env: N8N_BASIC_AUTH_ACTIVE, WEBHOOK_URL
# MySQL env: MYSQL_DATABASE=email_agent, MYSQL_USER, MYSQL_PASSWORD
# Laravel kết nối MySQL qua service name "mysql"
```

---

## TASK 2 – Laravel (API-only, không có logic)

### Migration

Tạo migration `create_emails_table` với columns:

| Column | Type | Ghi chú |
|---|---|---|
| id | bigIncrement | PK |
| email_id | string, unique | Gmail message ID |
| thread_id | string, nullable | |
| subject | string | |
| from_address | string | |
| received_at | timestamp, nullable | |
| summary | text, nullable | AI generated |
| priority | enum: URGENT/NORMAL/FYI | default NORMAL |
| action_required | text, nullable | AI generated |
| deadline | string, nullable | AI extracted |
| category | string | default 'other' |
| sentiment | string | default 'neutral' |
| key_points | json, nullable | |
| is_read | boolean | default false |
| is_done | boolean | default false |
| processed_at | timestamp, nullable | |
| timestamps | | |

Index trên: `priority`, `received_at`, `is_done`

### EmailController.php

Viết 4 method, **không có logic gì ngoài CRUD**:

```
store(Request $request)
  - Validate input
  - updateOrCreate theo email_id
  - Return 201 + data

index(Request $request)
  - Filter: ?priority=URGENT|NORMAL|FYI
  - Filter: ?is_done=true|false
  - Filter: ?date=today|week
  - Order: URGENT trước, sau đó theo received_at desc
  - Paginate 20
  - Return JSON

dailyDigest()
  - Lấy emails của ngày hôm nay
  - Group theo priority
  - Return: { urgent: [...], normal: [...], fyi: [...], total: N }

markDone(Email $email)
  - Update is_done = true, is_read = true
  - Return { success: true }
```

### routes/api.php

```php
// Tất cả route đều dùng middleware: auth:sanctum
POST   /api/emails                    → EmailController@store
GET    /api/emails                    → EmailController@index
GET    /api/emails/daily-digest       → DigestController@show
PATCH  /api/emails/{email}/done       → EmailController@markDone
```

**Quan trọng:** Thêm `api.php` vào `bootstrap/app.php` (Laravel 11+)

---

## TASK 3 – n8n Workflow 01: Email Intake Agent

Tạo file `n8n-workflows/01_email_intake_agent.json`

Đây là workflow CHÍNH, chạy mỗi 5 phút.

### Node sequence:

```
[1] Gmail Trigger
    ├── pollTimes: every 5 minutes
    ├── filters: unread, INBOX only
    └── output: raw email object

[2] Code Node – "Prepare & Sanitize"
    ├── Strip HTML tags từ body
    ├── Truncate body tối đa 2000 ký tự
    ├── Extract: id, threadId, subject, from, date, body
    └── output: clean email object

[3] OpenAI Node – "AI Agent Core" ← ĐÂY LÀ BRAIN
    ├── model: gpt-4o
    ├── temperature: 0.2
    ├── max_tokens: 600
    ├── system prompt: (xem bên dưới – SYSTEM PROMPT)
    ├── user prompt: Subject + From + Date + Body
    └── output: JSON string

[4] Code Node – "Parse & Validate AI Output"
    ├── JSON.parse response từ GPT
    ├── Validate các field bắt buộc có tồn tại
    ├── Fallback nếu parse fail: priority=NORMAL, summary="Parse error"
    ├── Merge với email metadata từ node [2]
    └── output: merged object

[5] HTTP Request – "Save to Laravel"
    ├── method: POST
    ├── url: {{ $env.LARAVEL_API_URL }}/api/emails
    ├── headers: Authorization Bearer {{ $env.LARAVEL_API_TOKEN }}
    ├── body: toàn bộ merged object từ node [4]
    └── continueOnFail: true (không dừng workflow nếu Laravel lỗi)

[6] IF Node – "Route by Priority"
    ├── condition: priority === "URGENT"
    ├── true  → [7] Format Urgent
    └── false → [8] No-op (kết thúc, đã lưu DB là đủ)

[7] Code Node – "Format Urgent Telegram Message"
    ├── Build markdown message với emoji
    ├── Bao gồm: subject, from, summary, action_required, deadline
    ├── Nếu key_points > 0: liệt kê bullet points
    └── output: { message: "...", chat_id: "..." }

[8] Telegram Node – "Send Urgent Alert"
    ├── chatId: {{ $env.TELEGRAM_CHAT_ID }}
    ├── text: {{ $json.message }}
    └── parse_mode: Markdown
```

### SYSTEM PROMPT cho node [3]:

```
Bạn là Email AI Agent. Phân tích email và trả về JSON hợp lệ.

PHÂN LOẠI PRIORITY:
- URGENT: cần phản hồi trong 24h, deadline gấp, từ khách hàng/sếp quan trọng, vấn đề blocker
- NORMAL: cần xử lý trong 2-3 ngày, không gấp
- FYI: chỉ đọc để biết, newsletter, auto-notification, không cần action

OUTPUT FORMAT (chỉ trả JSON, không thêm text, không dùng markdown code block):
{
  "summary": "2-3 câu tóm tắt bằng tiếng Việt, rõ ràng, đủ ý",
  "priority": "URGENT hoặc NORMAL hoặc FYI",
  "action_required": "mô tả action cụ thể nếu có, null nếu không cần",
  "deadline": "ngày/thời hạn cụ thể nếu đề cập, null nếu không có",
  "category": "work | personal | finance | newsletter | support | other",
  "sentiment": "positive | neutral | negative",
  "key_points": ["điểm chính 1", "điểm chính 2"]
}

RULES:
- Luôn trả về JSON hợp lệ, không có ký tự nào ngoài JSON
- key_points tối đa 3 điểm, mỗi điểm dưới 15 từ
- summary phải đủ để người đọc hiểu mà không cần đọc email gốc
- Nếu email là tiếng Anh, summary vẫn viết bằng tiếng Việt
```

---

## TASK 4 – n8n Workflow 02: Daily Digest Agent

Tạo file `n8n-workflows/02_daily_digest_agent.json`

Workflow này chạy theo lịch, tổng hợp email trong ngày gửi Telegram.

### Node sequence:

```
[1] Schedule Trigger
    └── chạy lúc 7:00 sáng mỗi ngày

[2] HTTP Request – "Fetch Digest from Laravel"
    ├── GET {{ $env.LARAVEL_API_URL }}/api/emails/daily-digest
    └── headers: Authorization Bearer {{ $env.LARAVEL_API_TOKEN }}

[3] Code Node – "Format Digest Message"
    ├── Đếm urgent/normal/fyi
    ├── Nếu total = 0: message "Không có email mới hôm nay 🎉"
    ├── Liệt kê tối đa 5 URGENT emails (subject + summary + action)
    ├── Liệt kê tối đa 3 NORMAL emails (subject + summary)
    ├── FYI: chỉ đếm số lượng, không liệt kê
    └── Format: Markdown với emoji, dưới 4096 ký tự (Telegram limit)

[4] Telegram Node – "Send Daily Digest"
    ├── chatId: {{ $env.TELEGRAM_CHAT_ID }}
    ├── text: {{ $json.message }}
    └── parse_mode: Markdown
```

---

## TASK 5 – Environment Variables

Tạo file `.env.example` với tất cả biến cần thiết:

```bash
# Laravel
APP_KEY=
DB_HOST=mysql
DB_DATABASE=email_agent
DB_USERNAME=
DB_PASSWORD=

# n8n
N8N_BASIC_AUTH_ACTIVE=true
N8N_BASIC_AUTH_USER=admin
N8N_BASIC_AUTH_PASSWORD=
WEBHOOK_URL=http://localhost:5678/

# Shared (dùng trong n8n environment variables)
LARAVEL_API_URL=http://laravel
LARAVEL_API_TOKEN=          # Sanctum token, tạo sau khi migrate
TELEGRAM_CHAT_ID=           # Lấy từ @userinfobot
OPENAI_API_KEY=             # sk-...

# MySQL
MYSQL_ROOT_PASSWORD=
MYSQL_DATABASE=email_agent
MYSQL_USER=
MYSQL_PASSWORD=
```

---

## CHECKLIST SAU KHI CODE XONG

Sau khi hoàn thành tất cả tasks, kiểm tra lại:

- [ ] `docker-compose up -d` chạy không lỗi, 4 containers healthy
- [ ] `POST /api/emails` nhận JSON từ n8n và lưu MySQL thành công
- [ ] `GET /api/emails?priority=URGENT` trả đúng format paginate
- [ ] `GET /api/emails/daily-digest` trả đúng structure `{urgent, normal, fyi, total}`
- [ ] Workflow JSON import vào n8n không báo lỗi node unknown
- [ ] n8n có đủ 4 credentials: Gmail OAuth2, OpenAI API, Telegram Bot, HTTP Header Auth
- [ ] Laravel KHÔNG có bất kỳ dòng code nào gọi OpenAI
- [ ] Laravel KHÔNG có Queue Jobs
- [ ] Toàn bộ AI logic chỉ nằm trong node [3] của workflow 01

---

## LƯU Ý CHO AI TOOL

- Không tự ý thêm Redis, queue, event, listener vào Laravel
- Không tự ý thêm node "sub-workflow" vào n8n nếu không được yêu cầu
- Mỗi file tạo ra phải compile/chạy được ngay, không có placeholder TODO
- n8n JSON phải đúng schema n8n v1, có đủ `nodes`, `connections`, `settings`
- Tất cả n8n credentials dùng tên chuẩn: `gmailOAuth2`, `openAiApi`, `telegramApi`, `httpHeaderAuth`
