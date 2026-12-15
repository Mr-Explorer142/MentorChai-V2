<?php

namespace App\Notifications;

use App\Models\Session;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

/** Sent to the student when the mentor accepts their session request. */
class SessionAcceptedNotification extends Notification implements ShouldBroadcast
{
    public function __construct(public Session $session) {}

    /** @return array<int, string> */
    public function via(object $notifiable): array
    {
        return ['database', 'broadcast'];
    }

    /** @return array<int, PrivateChannel> */
    public function broadcastOn(): array
    {
        return [new PrivateChannel('App.Models.User.'.$this->session->student_id)];
    }

    public function broadcastAs(): string
    {
        return 'session.notification';
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }

    /** @return array<string, mixed> */
    public function toArray(object $notifiable): array
    {
        $this->session->loadMissing(['mentor.mentorProfile', 'student.studentProfile']);

        return [
            'type' => 'session_accepted',
            'message' => 'Your mentor accepted the "'.$this->session->title.'" session — Pay Now to confirm your seat.',
            'session_id' => $this->session->id,
            'session_title' => $this->session->title,
            'status' => $this->session->status,
            'payment_status' => $this->session->payment_status,
            'price' => (float) $this->session->price,
            'duration_minutes' => $this->session->duration_minutes,
            'scheduled_at' => $this->session->scheduled_at?->toIso8601String(),
            'actor_id' => $this->session->mentor_id,
            'actor_name' => $this->session->mentor?->name,
            'mentor_id' => $this->session->mentor_id,
            'student_id' => $this->session->student_id,
        ];
    }
}
