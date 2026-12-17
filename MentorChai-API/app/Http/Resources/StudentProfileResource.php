<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class StudentProfileResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'bio' => $this->bio,
            'learning_goals' => $this->learning_goals,
            'avatar_url' => $this->avatar_url,
            'cover_url' => $this->cover_url,
            'current_education_level' => $this->current_education_level,
            'institution_name' => $this->institution_name,
            'occupation_type' => $this->occupation_type,
            'occupation_detail' => $this->occupation_detail,
            'has_occupation_proof' => filled($this->occupation_proof_path),
            'has_nid_photo' => filled($this->nid_photo_path),
        ];
    }
}
