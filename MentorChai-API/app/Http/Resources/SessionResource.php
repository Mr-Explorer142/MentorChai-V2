<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SessionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'student_note' => $this->student_note,
            'mentor_id' => $this->mentor_id,
            'student_id' => $this->student_id,
            'mentor' => new UserResource($this->whenLoaded('mentor')),
            'student' => new UserResource($this->whenLoaded('student')),
            'scheduled_at' => $this->scheduled_at?->toIso8601String(),
            'duration_minutes' => $this->duration_minutes,
            'status' => $this->status,
            'price' => (float) $this->price,
            'payment_status' => $this->payment_status ?? 'pending',
            'payment_gateway' => $this->payment_gateway,
            'paid_at' => $this->paid_at?->toIso8601String(),
            'video_end_requested_at' => $this->video_end_requested_at?->toIso8601String(),
            'video_end_requested_by' => $this->video_end_requested_by,
            'mentor_left_at' => $this->mentor_left_at?->toIso8601String(),
            'student_left_at' => $this->student_left_at?->toIso8601String(),
            'review' => new ReviewResource($this->whenLoaded('review')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
