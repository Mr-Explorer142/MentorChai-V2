<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MentorProfileResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $isOwner = $request->user()?->id === $this->user_id;
        $completion = $isOwner ? $this->completionData() : null;

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'headline' => $this->headline,
            'bio' => $this->bio,
            'expertise' => $this->expertise ?? [],
            'hourly_rate' => (float) $this->hourly_rate,
            'avatar_url' => $this->avatar_url,
            'cover_url' => $this->cover_url,
            'rating' => (float) $this->rating_cache,
            'reviews_count' => $this->whenCounted('reviews'),
            'highest_education_level' => $this->highest_education_level,
            'education_history' => $this->education_history ?? [],
            'preferred_working_hours_from' => $this->preferred_working_hours_from ? substr((string) $this->preferred_working_hours_from, 0, 5) : null,
            'preferred_working_hours_to' => $this->preferred_working_hours_to ? substr((string) $this->preferred_working_hours_to, 0, 5) : null,
            'working_days' => $this->working_days ?? [],
            'occupation_type' => $this->occupation_type,
            'occupation_detail' => $this->occupation_detail,
            'has_occupation_proof' => filled($this->occupation_proof_path),
            'has_nid_photo' => filled($this->nid_photo_path),
            'is_verified' => $this->isListed(),
            'achievements' => AchievementResource::collection($this->whenLoaded('achievements')),
            'completion_percent' => $this->when($isOwner, $this->completion_percent),
            'completion_missing' => $this->when($isOwner, $completion['missing'] ?? []),
            'is_listed' => $this->when($isOwner, $this->isListed()),
        ];
    }
}
