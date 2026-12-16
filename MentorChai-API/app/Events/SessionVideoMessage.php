<?php

namespace App\Events;

use App\Models\Session;
use App\Models\SessionMessage;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Queued broadcast: dispatching must never block on Reverb being
 * up (a dead Reverb hangs synchronous broadcasts for ~30s). The
 * call page polls chat history as a fallback when no worker runs.
 */
class SessionVideoMessage implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Session $session, public SessionMessage $message) {}

    /** @return array<int, PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('session.'.$this->session->id)];
    }

    public function broadcastAs(): string
    {
        return 'session.video.message';
    }

    /** @return array<string, mixed> */
    public function broadcastWith(): array
    {
        return [
            'id' => $this->message->id,
            'session_id' => $this->session->id,
            'user_id' => $this->message->user_id,
            'body' => $this->message->body,
            'created_at' => $this->message->created_at?->toIso8601String(),
        ];
    }
}
