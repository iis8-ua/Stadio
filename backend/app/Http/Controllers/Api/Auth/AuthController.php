<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\AuthSessionResource;
use App\Http\Resources\UserResource;
use App\Services\Auth\AuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(LoginRequest $request, AuthService $authService): JsonResponse
    {
        $email = Str::lower(trim((string) $request->input('email')));
        $key = 'login:'.$email.'|'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.login_per_minute', 5));

        //error si supera los maximos intentos permitidos
        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            $seconds = max(1, RateLimiter::availableIn($key));

            return response()->json([
                'message' => 'Demasiados intentos de inicio de sesión. Inténtalo de nuevo más tarde.',
                'code' => 'TOO_MANY_REQUESTS',
            ], 429, ['Retry-After' => (string) $seconds]);
        }

        try {
            $user = $authService->loginWeb($email, (string) $request->input('password'));
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        return response()->json((new AuthSessionResource($user))->resolve($request));
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(
            (new UserResource($request->user()->load('profiles')))->resolve($request),
        );
    }

    public function logout(Request $request, AuthService $authService): Response
    {
        $authService->logout($request);

        return response()->noContent();
    }
}
