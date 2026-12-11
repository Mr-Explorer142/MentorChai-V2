<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MentorResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'is_online' => $this->is_online,
            'students_taught' => (int) ($this->students_taught_count ?? 0),
            'profile' => new MentorProfileResource($this->whenLoaded('mentorProfile')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
