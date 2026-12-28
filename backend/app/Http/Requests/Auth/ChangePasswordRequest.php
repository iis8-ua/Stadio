<?php

namespace App\Http\Requests\Auth;

use App\Services\Auth\PasswordPolicy;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class ChangePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'currentPassword' => ['required', 'string'],
            'newPassword' => [
                'required',
                'string',
                'same:newPasswordConfirmation',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_string($value) || ! PasswordPolicy::passes($value)) {
                        $fail(PasswordPolicy::message());
                    }
                },
            ],
            'newPasswordConfirmation' => ['required', 'string'],
        ];
    }
}
