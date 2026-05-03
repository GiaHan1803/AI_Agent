<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Email;
use Illuminate\Http\JsonResponse;

class DigestController extends Controller
{
    /**
     * Daily digest — emails received today, grouped by priority.
     */
    public function show(): JsonResponse
    {
        $todayEmails = Email::whereDate('received_at', today())->get();

        $grouped = [
            'urgent' => $todayEmails->where('priority', 'URGENT')->values(),
            'normal' => $todayEmails->where('priority', 'NORMAL')->values(),
            'fyi' => $todayEmails->where('priority', 'FYI')->values(),
            'total' => $todayEmails->count(),
        ];

        return response()->json($grouped);
    }
}
