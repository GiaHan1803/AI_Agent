<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Email;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EmailController extends Controller
{
    /**
     * Store or update an email from n8n.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email_id' => 'required|string|max:255',
            'thread_id' => 'nullable|string|max:255',
            'subject' => 'required|string|max:500',
            'from_address' => 'required|string|max:255',
            'received_at' => 'nullable|date',
            'summary' => 'nullable|string',
            'priority' => 'nullable|in:URGENT,NORMAL,FYI',
            'action_required' => 'nullable|string',
            'deadline' => 'nullable|string|max:255',
            'category' => 'nullable|string|max:100',
            'sentiment' => 'nullable|string|max:50',
            'key_points' => 'nullable|array',
            'is_read' => 'nullable|boolean',
            'is_done' => 'nullable|boolean',
        ]);

        $email = Email::updateOrCreate(
            ['email_id' => $validated['email_id']],
            array_merge($validated, ['processed_at' => now()])
        );

        return response()->json([
            'success' => true,
            'data' => $email,
        ], 201);
    }

    /**
     * List emails with filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Email::query();

        // Filter by priority
        if ($request->has('priority')) {
            $query->where('priority', $request->query('priority'));
        }

        // Filter by is_done
        if ($request->has('is_done')) {
            $query->where('is_done', filter_var($request->query('is_done'), FILTER_VALIDATE_BOOLEAN));
        }

        // Filter by date
        if ($request->query('date') === 'today') {
            $query->whereDate('received_at', today());
        } elseif ($request->query('date') === 'week') {
            $query->where('received_at', '>=', now()->startOfWeek());
        }

        // Order: URGENT first, then by received_at desc
        $emails = $query
            ->orderByRaw("FIELD(priority, 'URGENT', 'NORMAL', 'FYI')")
            ->orderByDesc('received_at')
            ->paginate(20);

        return response()->json($emails);
    }

    /**
     * Mark an email as done.
     */
    public function markDone(Email $email): JsonResponse
    {
        $email->update(['is_done' => true, 'is_read' => true]);

        return response()->json(['success' => true]);
    }
}
