<?php

namespace App\Http\Requests\Auth;

use App\Services\Auth\PasswordPolicy;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class ResetPasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'token' => ['required', 'string'],
            'password' => [
                'required',
                'string',
                'same:passwordConfirmation',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_string($value) || ! PasswordPolicy::passes($value)) {
                        $fail(PasswordPolicy::message());
                    }
                },
            ],
            'passwordConfirmation' => ['required', 'string'],
        ];
    }
}
