<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyEmailRequest;
use App\Services\Auth\EmailVerificationService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class EmailVerificationController extends Controller
{
    public function verify(
        VerifyEmailRequest $request,
        EmailVerificationService $emailVerificationService,
    ): Response {
        $key = 'verify-email:'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.verification_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        try {
            $emailVerificationService->verify((string) $request->input('token'));
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        return response()->noContent();
    }

    public function resend(
        Request $request,
        EmailVerificationService $emailVerificationService,
    ): Response {
        $user = $request->user();

        if ($user->role !== 'client') {
            throw new AuthorizationException;
        }

        $key = 'resend-verification:'.$user->getKey().'|'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.verification_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        RateLimiter::hit($key, 60);
        $emailVerificationService->resendVerification($user);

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
