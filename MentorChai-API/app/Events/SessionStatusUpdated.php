<?php

namespace App\Events;

use App\Models\Session;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Broadcast when a mentorship session changes status, so mentor and
 * student dashboards update simultaneously via Laravel Reverb.
 *
 * Channels: private-session.{id}, private-mentor.{mentorId} and
 * (when a student is booked) private-student.{studentId}, so both
 * dashboards can update live without polling.
 */
class SessionStatusUpdated implements ShouldBroadcast
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(public Session $session) {}

    /**
     * @return array<int, PrivateChannel>
     */
    public function broadcastOn(): array
    {
        $channels = [
            new PrivateChannel('session.'.$this->session->id),
            new PrivateChannel('mentor.'.$this->session->mentor_id),
        ];

        if ($this->session->student_id !== null) {
            $channels[] = new PrivateChannel('student.'.$this->session->student_id);
        }

        return $channels;
    }

    public function broadcastAs(): string
    {
        return 'session.status.updated';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'session_id' => $this->session->id,
            'title' => $this->session->title,
            'status' => $this->session->status,
            'payment_status' => $this->session->payment_status,
            'payment_gateway' => $this->session->payment_gateway,
            'price' => (float) $this->session->price,
            'mentor_id' => $this->session->mentor_id,
            'student_id' => $this->session->student_id,
            'scheduled_at' => $this->session->scheduled_at?->toIso8601String(),
            'video_end_requested_at' => $this->session->video_end_requested_at?->toIso8601String(),
            'video_end_requested_by' => $this->session->video_end_requested_by,
            'mentor_left_at' => $this->session->mentor_left_at?->toIso8601String(),
            'student_left_at' => $this->session->student_left_at?->toIso8601String(),
            'updated_at' => now()->toIso8601String(),
        ];
    }
}
