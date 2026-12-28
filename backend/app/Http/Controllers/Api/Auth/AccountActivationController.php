<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ActivateAccountRequest;
use App\Services\Auth\AccountService;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class AccountActivationController extends Controller
{
    public function activate(ActivateAccountRequest $request, AccountService $accountService): Response
    {
        $key = 'activation:'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.activation_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            $seconds = max(1, RateLimiter::availableIn($key));

            return response()->json([
                'message' => 'Demasiados intentos de activación. Inténtalo de nuevo más tarde.',
                'code' => 'TOO_MANY_REQUESTS',
            ], 429, ['Retry-After' => (string) $seconds]);
        }

        try {
            $accountService->activateAccount(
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
}
