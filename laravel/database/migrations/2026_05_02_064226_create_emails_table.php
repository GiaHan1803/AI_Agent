<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('emails', function (Blueprint $table) {
            $table->id();
            $table->string('email_id')->unique();
            $table->string('thread_id')->nullable();
            $table->string('subject');
            $table->string('from_address');
            $table->timestamp('received_at')->nullable();
            $table->text('summary')->nullable();
            $table->enum('priority', ['URGENT', 'NORMAL', 'FYI'])->default('NORMAL');
            $table->text('action_required')->nullable();
            $table->string('deadline')->nullable();
            $table->string('category')->default('other');
            $table->string('sentiment')->default('neutral');
            $table->json('key_points')->nullable();
            $table->boolean('is_read')->default(false);
            $table->boolean('is_done')->default(false);
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();

            $table->index('priority');
            $table->index('received_at');
            $table->index('is_done');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emails');
    }
};
