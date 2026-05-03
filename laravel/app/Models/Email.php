<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Email extends Model
{
    protected $fillable = [
        'email_id',
        'thread_id',
        'subject',
        'from_address',
        'received_at',
        'summary',
        'priority',
        'action_required',
        'deadline',
        'category',
        'sentiment',
        'key_points',
        'is_read',
        'is_done',
        'processed_at',
    ];

    protected function casts(): array
    {
        return [
            'key_points' => 'array',
            'is_read' => 'boolean',
            'is_done' => 'boolean',
            'received_at' => 'datetime',
            'processed_at' => 'datetime',
        ];
    }
}
