<?php

namespace App\Services\Auth;

use App\Models\AccountActionToken;
use App\Models\User;
use App\Notifications\VerifyEmailNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class EmailVerificationService
{
    public function __construct(private readonly AuditService $auditService) {}

    public function sendVerification(User $user): void
    {
        $this->issueAndNotify($user, 'auth.email_verification_sent');
    }

    public function resendVerification(User $user): void
    {
        if ($user->email_verified_at !== null) {
            return;
        }

        $this->issueAndNotify($user, 'auth.email_verification_resent');
    }

    public function verify(string $token): User
    {
        $actionToken = AccountActionToken::query()
            ->where('type', 'email_verification')
            ->where('token_hash', hash('sha256', $token))
            ->first();

        if ($actionToken === null
            || $actionToken->used_at !== null
            || now()->greaterThanOrEqualTo($actionToken->expires_at)) {
            throw ValidationException::withMessages([
                'token' => ['El enlace de verificación no es válido o ha caducado.'],
            ]);
        }

        $user = $actionToken->user;

        if ($user === null) {
            throw ValidationException::withMessages([
                'token' => ['El enlace de verificación no es válido o ha caducado.'],
            ]);
        }

        DB::transaction(function () use ($actionToken, $user): void {
            $updated = AccountActionToken::query()
                ->whereKey($actionToken->getKey())
                ->whereNull('used_at')
                ->update(['used_at' => now()]);

            if ($updated === 0) {
                throw ValidationException::withMessages([
                    'token' => ['El enlace de verificación no es válido o ha caducado.'],
                ]);
            }

            $user->forceFill(['email_verified_at' => now()])->save();

            $this->auditService->log(
                'auth.email_verified',
                $user,
                'user',
                $user->getKey(),
            );
        });

        return $user->refresh();
    }

    private function issueAndNotify(User $user, string $auditAction): void
    {
        $plainToken = DB::transaction(function () use ($user, $auditAction): string {
            $user->accountActionTokens()
                ->where('type', 'email_verification')
                ->whereNull('used_at')
                ->update(['used_at' => now()]);

            $plainToken = Str::random(64);
            $ttlMinutes = (int) config('security.action_tokens.email_verification_ttl_minutes', 1440);

            $user->accountActionTokens()->create([
                'type' => 'email_verification',
                'token_hash' => hash('sha256', $plainToken),
                'expires_at' => now()->addMinutes($ttlMinutes),
                'used_at' => null,
            ]);

            $this->auditService->log(
                $auditAction,
                $user,
                'user',
                $user->getKey(),
            );

            return $plainToken;
        });

        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $verifyUrl = $frontendUrl.'/verify-email?'.http_build_query(['token' => $plainToken]);

        $user->notify(new VerifyEmailNotification($verifyUrl, $user->name));
    }
}
