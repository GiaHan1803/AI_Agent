<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        User::factory()->create([
            'name' => 'Test User',
            'email' => 'test@example.com',
        ]);

        \App\Models\Email::insert([
            [
                'email_id' => 'msg_1',
                'subject' => '🚨 URGENT: Server Database Bị Quá Tải',
                'from_address' => 'sysadmin@company.com',
                'summary' => 'Hệ thống cảnh báo server production đang chạm ngưỡng 99% CPU và RAM. Cần nâng cấp ngay lập tức.',
                'priority' => 'URGENT',
                'category' => 'system',
                'sentiment' => 'negative',
                'key_points' => json_encode(['CPU chạm 99%', 'Nguy cơ sập hệ thống', 'Cần upscale AWS ngay']),
                'action_required' => 'Nâng cấp cấu hình Server (Upscale)',
                'deadline' => 'Hôm nay',
                'is_read' => true,
                'is_done' => false,
                'received_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'email_id' => 'msg_2',
                'subject' => 'Thư mời họp mặt cuối năm',
                'from_address' => 'hr@company.com',
                'summary' => 'Phòng HR gửi thông báo lịch tiệc cuối năm của công ty vào ngày 28/12.',
                'priority' => 'NORMAL',
                'category' => 'work',
                'sentiment' => 'positive',
                'key_points' => json_encode(['Tiệc cuối năm', 'Ngày 28/12', 'Khách sạn Caravelle']),
                'action_required' => 'Xác nhận tham dự qua link form',
                'deadline' => 'Trước thứ 6',
                'is_read' => false,
                'is_done' => false,
                'received_at' => now()->subMinutes(30),
                'created_at' => now()->subMinutes(30),
                'updated_at' => now()->subMinutes(30),
            ],
            [
                'email_id' => 'msg_3',
                'subject' => 'AWS Bill cho tháng này',
                'from_address' => 'billing@aws.amazon.com',
                'summary' => 'Hóa đơn dịch vụ AWS tháng này là $450.23, đã tự động thanh toán qua thẻ tín dụng.',
                'priority' => 'FYI',
                'category' => 'finance',
                'sentiment' => 'neutral',
                'key_points' => json_encode(['Hóa đơn tháng', 'Tổng tiền $450.23', 'Đã thanh toán']),
                'action_required' => null,
                'deadline' => null,
                'is_read' => true,
                'is_done' => true,
                'received_at' => now()->subHours(5),
                'created_at' => now()->subHours(5),
                'updated_at' => now()->subHours(5),
            ],
            [
                'email_id' => 'msg_4',
                'subject' => 'Yêu cầu hỗ trợ: Không thể đăng nhập',
                'from_address' => 'khachhang_vip@gmail.com',
                'summary' => 'Khách hàng VIP phàn nàn không thể đăng nhập vào ứng dụng di động từ sáng nay.',
                'priority' => 'URGENT',
                'category' => 'support',
                'sentiment' => 'negative',
                'key_points' => json_encode(['Lỗi đăng nhập', 'App iOS', 'Khách hàng VIP']),
                'action_required' => 'Kiểm tra tài khoản KH và fix lỗi auth',
                'deadline' => 'ASAP',
                'is_read' => false,
                'is_done' => false,
                'received_at' => now()->subHours(1),
                'created_at' => now()->subHours(1),
                'updated_at' => now()->subHours(1),
            ],
        ]);
    }
}
