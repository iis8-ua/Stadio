<?php

namespace App\Services\Auth;

use App\Models\AccountActionToken;
use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PasswordResetService
{
    public function __construct(private readonly AuditService $auditService) {}

    public function sendResetLink(string $email): void
    {
        $normalizedEmail = strtolower(trim($email));
        $user = User::query()
            ->where('email', $normalizedEmail)
            ->where('status', 'active')
            ->first();

        if ($user === null) {
            return;
        }

        $plainToken = DB::transaction(function () use ($user): string {
            $user->accountActionTokens()
                ->where('type', 'password_reset')
                ->whereNull('used_at')
                ->update(['used_at' => now()]);

            $plainToken = Str::random(64);
            $ttlMinutes = (int) config('security.action_tokens.password_reset_ttl_minutes', 60);

            $user->accountActionTokens()->create([
                'type' => 'password_reset',
                'token_hash' => hash('sha256', $plainToken),
                'expires_at' => now()->addMinutes($ttlMinutes),
                'used_at' => null,
            ]);

            $this->auditService->log(
                'auth.password_reset_requested',
                $user,
                'user',
                $user->getKey(),
            );

            return $plainToken;
        });

        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $resetUrl = $frontendUrl.'/reset-password?'.http_build_query([
            'token' => $plainToken,
            'email' => $normalizedEmail,
        ]);

        $user->notify(new ResetPasswordNotification($resetUrl, $user->name));
    }

    public function resetPassword(string $email, string $token, string $password): void
    {
        if (! PasswordPolicy::passes($password)) {
            throw ValidationException::withMessages([
                'password' => [PasswordPolicy::message()],
            ]);
        }

        $normalizedEmail = strtolower(trim($email));
        $user = User::query()
            ->where('email', $normalizedEmail)
            ->where('status', 'active')
            ->first();

        if ($user === null) {
            throw $this->invalidTokenException();
        }

        $actionToken = AccountActionToken::query()
            ->where('user_id', $user->getKey())
            ->where('type', 'password_reset')
            ->where('token_hash', hash('sha256', $token))
            ->first();

        if ($actionToken === null
            || $actionToken->used_at !== null
            || now()->greaterThanOrEqualTo($actionToken->expires_at)) {
            throw $this->invalidTokenException();
        }

        DB::transaction(function () use ($actionToken, $user, $password): void {
            $updated = AccountActionToken::query()
                ->whereKey($actionToken->getKey())
                ->whereNull('used_at')
                ->update(['used_at' => now()]);

            if ($updated === 0) {
                throw $this->invalidTokenException();
            }

            $user->forceFill([
                'password' => Hash::make($password),
                'remember_token' => Str::random(60),
            ])->save();

            $this->auditService->log(
                'auth.password_reset',
                $user,
                'user',
                $user->getKey(),
            );
        });
    }

    private function invalidTokenException(): ValidationException
    {
        return ValidationException::withMessages([
            'token' => ['El enlace de restablecimiento no es válido o ha caducado.'],
        ]);
    }
}
