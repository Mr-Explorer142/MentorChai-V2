<?php

namespace App\Http\Requests\Session;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class BookSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Instant bookings: 30 minutes minimum, 3 hours maximum in 30-min steps.
     * Price is always recomputed server-side from the mentor's hourly rate.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'topic' => ['required', 'string', 'max:100'],
            'duration_minutes' => ['required', 'integer', 'in:30,60,90,120,150,180'],
            'gateway' => ['nullable', 'string', 'in:sslcommerz,paddle'],
            'student_note' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $mentor = $this->route('user');

            if (! $mentor?->relationLoaded('mentorProfile')) {
                $mentor?->load('mentorProfile');
            }

            $expertise = $mentor?->mentorProfile?->expertise ?? [];

            if ($this->filled('topic') && ! in_array($this->string('topic')->toString(), $expertise, true)) {
                $validator->errors()->add('topic', 'Please pick one of the mentor\'s listed topics.');
            }
        });
    }
}
