<?php

namespace App\Http\Requests\Profile;

use App\Models\MentorProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMentorProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isMentor() ?? false;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'headline' => ['sometimes', 'nullable', 'string', 'max:255'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:3000'],
            'expertise' => ['sometimes', 'nullable', 'array', 'max:20'],
            'expertise.*' => ['string', 'max:100'],
            'hourly_rate' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:100000'],
            'highest_education_level' => ['sometimes', 'nullable', Rule::in(MentorProfile::EDUCATION_LEVELS)],
            'education_history' => ['sometimes', 'nullable', 'array', 'max:10'],
            'education_history.*.level' => ['required_with:education_history', Rule::in(MentorProfile::EDUCATION_LEVELS)],
            'education_history.*.institution' => ['required_with:education_history', 'string', 'max:255'],
            'education_history.*.result' => ['required_with:education_history', 'string', 'max:100'],
            'education_history.*.passing_year' => ['required_with:education_history', 'integer', 'between:1950,2100'],
            'preferred_working_hours_from' => ['sometimes', 'nullable', 'date_format:H:i'],
            'preferred_working_hours_to' => ['sometimes', 'nullable', 'date_format:H:i', 'after:preferred_working_hours_from'],
            'working_days' => ['sometimes', 'nullable', 'array', 'max:7'],
            'working_days.*' => ['string', 'in:Saturday,Sunday,Monday,Tuesday,Wednesday,Thursday,Friday'],
            'occupation_type' => ['sometimes', 'nullable', Rule::in(MentorProfile::OCCUPATIONS)],
            'occupation_detail' => ['sometimes', 'nullable', 'required_with:occupation_type', 'string', 'max:255'],
        ];
    }
}
