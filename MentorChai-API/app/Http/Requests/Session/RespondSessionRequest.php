<?php

namespace App\Http\Requests\Session;

use Illuminate\Foundation\Http\FormRequest;

class RespondSessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'action' => ['required', 'string', 'in:accept,reject'],
        ];
    }
}
