<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

class NotificationController extends Controller
{
    /** Authenticated user's notifications, newest first. */
    public function index(Request $request): JsonResponse
    {
        $notifications = $request->user()->notifications()
            ->latest()
            ->paginate((int) $request->query('per_page', 20));

        return response()->json([
            'data' => $notifications->getCollection()->map(fn ($notification) => $this->format($notification))->values(),
            'unread_count' => $request->user()->unreadNotifications()->count(),
            'meta' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
            ],
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json(['data' => ['unread_count' => $request->user()->unreadNotifications()->count()]]);
    }

    /** Mark one of the user's notifications as read (others get 404). */
    public function markRead(Request $request, string $notification): JsonResponse
    {
        $record = $request->user()->notifications()->find($notification);

        if ($record === null) {
            throw new ModelNotFoundException('Notification not found.');
        }

        $record->markAsRead();

        return response()->json(['data' => $this->format($record->refresh())]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return response()->json(['data' => ['unread_count' => 0]]);
    }

    /** @param  DatabaseNotification  $notification */
    private function format(object $notification): array
    {
        return [
            'id' => $notification->id,
            'type' => $notification->data['type'] ?? class_basename($notification->type),
            'data' => $notification->data,
            'read_at' => $notification->read_at?->toIso8601String(),
            'created_at' => $notification->created_at?->toIso8601String(),
        ];
    }
}
