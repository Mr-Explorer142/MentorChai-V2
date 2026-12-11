<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'role' => ['required', 'in:mentor,student'],
            'headline' => ['nullable', 'required_if:role,mentor', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:2000'],
            'expertise' => ['nullable', 'array'],
            'expertise.*' => ['string', 'max:100'],
            'hourly_rate' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'learning_goals' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
