<?php

namespace App\Http\Requests\Session;

use Illuminate\Foundation\Http\FormRequest;

class PaySessionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'gateway' => ['required', 'string', 'in:sslcommerz,paddle'],
        ];
    }
}
