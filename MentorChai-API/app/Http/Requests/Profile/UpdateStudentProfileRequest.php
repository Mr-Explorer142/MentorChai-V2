<?php

namespace App\Http\Requests\Profile;

use App\Models\MentorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isStudent() ?? false;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'bio' => ['sometimes', 'nullable', 'string', 'max:3000'],
            'learning_goals' => ['sometimes', 'nullable', 'string', 'max:3000'],
            'current_education_level' => ['sometimes', 'nullable', Rule::in(MentorProfile::EDUCATION_LEVELS)],
            'institution_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'occupation_type' => ['sometimes', 'nullable', Rule::in(MentorProfile::OCCUPATIONS)],
            'occupation_detail' => ['sometimes', 'nullable', 'required_with:occupation_type', 'string', 'max:255'],
        ];
    }
}
