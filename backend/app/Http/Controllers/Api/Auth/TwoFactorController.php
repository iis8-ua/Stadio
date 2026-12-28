<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ConfirmTwoFactorRequest;
use App\Http\Requests\Auth\VerifyTwoFactorRequest;
use App\Http\Resources\AuthSessionResource;
use App\Services\Auth\AuthService;
use App\Services\Auth\TwoFactorService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class TwoFactorController extends Controller
{
    public function setup(Request $request, TwoFactorService $twoFactorService): JsonResponse
    {
        $user = $request->user();
        $this->ensureAdmin($user->role);

        $key = 'two-factor-setup:'.$user->getKey();
        $maxAttempts = max(1, (int) config('security.rate_limits.two_factor_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        RateLimiter::hit($key, 60);

        return response()->json($twoFactorService->setup($user));
    }

    public function confirm(
        ConfirmTwoFactorRequest $request,
        TwoFactorService $twoFactorService,
    ): Response {
        $user = $request->user();
        $this->ensureAdmin($user->role);

        $key = 'two-factor-confirm:'.$user->getKey();
        $maxAttempts = max(1, (int) config('security.rate_limits.two_factor_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        try {
            $twoFactorService->confirm($user, (string) $request->input('code'));
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        return response()->noContent();
    }

    public function disable(Request $request, TwoFactorService $twoFactorService): Response
    {
        $user = $request->user();
        $this->ensureAdmin($user->role);

        $twoFactorService->disable($user);

        return response()->noContent();
    }

    public function regenerateRecoveryCodes(
        Request $request,
        TwoFactorService $twoFactorService,
    ): JsonResponse {
        $user = $request->user();
        $this->ensureAdmin($user->role);

        $key = 'two-factor-recovery:'.$user->getKey();
        $maxAttempts = max(1, (int) config('security.rate_limits.two_factor_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        RateLimiter::hit($key, 60);
        $recoveryCodes = $twoFactorService->regenerateRecoveryCodes($user);

        return response()->json(['recoveryCodes' => $recoveryCodes]);
    }

    public function verify(
        VerifyTwoFactorRequest $request,
        TwoFactorService $twoFactorService,
        AuthService $authService,
    ): JsonResponse {
        $key = 'two-factor-verify:'.$request->ip();
        $maxAttempts = max(1, (int) config('security.rate_limits.two_factor_per_minute', 5));

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            return $this->tooManyRequestsResponse($key);
        }

        try {
            $result = $twoFactorService->verifyChallenge(
                (string) $request->input('challengeToken'),
                (string) $request->input('code'),
            );
        } catch (ValidationException $exception) {
            RateLimiter::hit($key, 60);

            throw $exception;
        }

        RateLimiter::clear($key);

        $user = $result['user'];

        if ($result['context'] === 'token') {
            $plainTextToken = $authService->issueToken($user, $result['device_name'] ?? 'mobile');

            return response()->json(
                (new AuthSessionResource($user, $plainTextToken))->resolve($request),
            );
        }

        $user = $authService->completeWebLogin($user);

        return response()->json((new AuthSessionResource($user))->resolve($request));
    }

    private function ensureAdmin(string $role): void
    {
        if ($role !== 'admin') {
            throw new AuthorizationException;
        }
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
