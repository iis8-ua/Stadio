<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Services\Auth\PasswordResetService;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class PasswordResetController extends Controller
{
    public function forgotPassword(
        ForgotPasswordRequest $request,
        PasswordResetService $passwordResetService,
    ): Response {
        $email = Str::lower(trim((string) $request->input('email')));
        $key = 'forgot-password:'.$email.'|'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.password_reset_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        RateLimiter::hit($key, 60);
        $passwordResetService->sendResetLink($email);

        return response()->noContent();
    }

    public function resetPassword(
        ResetPasswordRequest $request,
        PasswordResetService $passwordResetService,
    ): Response {
        $email = Str::lower(trim((string) $request->input('email')));
        $key = 'reset-password:'.$email.'|'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.password_reset_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        try {
            $passwordResetService->resetPassword(
                $email,
                (string) $request->input('token'),
                (string) $request->input('password'),
            );
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        return response()->noContent();
    }

    private function tooManyRequestsResponse(string $key): Response
    {
        $seconds = max(1, RateLimiter::availableIn($key));

        return response()->json([
            'message' => 'Demasiados intentos. Inténtalo de nuevo más tarde.',
            'code' => 'TOO_MANY_REQUESTS',
        ], 429, ['Retry-After' => (string) $seconds]);
    }
}
