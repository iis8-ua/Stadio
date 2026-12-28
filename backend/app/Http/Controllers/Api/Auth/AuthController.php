<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\TokenLoginRequest;
use App\Http\Resources\AuthSessionResource;
use App\Http\Resources\UserResource;
use App\Services\Auth\AuthService;
use App\Services\Auth\TwoFactorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(
        LoginRequest $request,
        AuthService $authService,
        TwoFactorService $twoFactorService,
    ): JsonResponse {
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
            $candidate = $authService->validateCredentials($email, (string) $request->input('password'));

            //sirve de momento para el admin pero en un futuro se puede meter para mas tipos de usuario
            if ($twoFactorService->requiresTwoFactor($candidate)) {
                RateLimiter::clear($key);

                return response()->json(
                    $twoFactorService->createChallenge($candidate, 'web'),
                    202,
                );
            }

            $user = $authService->loginWeb($email, (string) $request->input('password'));
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        return response()->json((new AuthSessionResource($user))->resolve($request));
    }

    public function token(
        TokenLoginRequest $request,
        AuthService $authService,
        TwoFactorService $twoFactorService,
    ): JsonResponse {
        $email = Str::lower(trim((string) $request->input('email')));
        $key = 'token:'.$email.'|'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.token_per_minute', 10));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            $seconds = max(1, RateLimiter::availableIn($key));

            return response()->json([
                'message' => 'Demasiados intentos de solicitud de token. Inténtalo de nuevo más tarde.',
                'code' => 'TOO_MANY_REQUESTS',
            ], 429, ['Retry-After' => (string) $seconds]);
        }

        try {
            $user = $authService->validateCredentials(
                $email,
                (string) $request->input('password'),
            );

            if ($user->role === 'admin'
                && (bool) config('security.two_factor.required_for_admin', true)
                && ! $user->hasTwoFactorEnabled()) {
                RateLimiter::clear($key);

                return response()->json([
                    'message' => 'Debes configurar la verificación en dos pasos antes de usar la API.',
                    'code' => 'TWO_FACTOR_SETUP_REQUIRED',
                ], 403);
            }

            if ($twoFactorService->requiresTwoFactor($user)) {
                RateLimiter::clear($key);
                $deviceName = (string) $request->input('deviceName');

                return response()->json(
                    $twoFactorService->createChallenge($user, 'token', $deviceName),
                    202,
                );
            }
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        $plainTextToken = $authService->issueToken(
            $user,
            (string) $request->input('deviceName'),
        );

        return response()->json(
            (new AuthSessionResource($user->load('profiles'), $plainTextToken))->resolve($request),
            201,
        );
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
