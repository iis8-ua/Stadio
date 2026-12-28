<?php

namespace App\Services\Auth;

use App\Models\TwoFactorChallenge;
use App\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use PragmaRX\Google2FA\Google2FA;

class TwoFactorService
{
    private const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public function __construct(private readonly AuditService $auditService) {}

    public function requiresTwoFactor(User $user): bool
    {
        return $user->role === 'admin'
            && $user->two_factor_confirmed_at !== null
            && $user->two_factor_secret !== null;
    }

    public function setup(User $user): array
    {
        if ($user->two_factor_confirmed_at !== null) {
            throw ValidationException::withMessages([
                'twoFactor' => ['La verificación en dos pasos ya está activa.'],
            ]);
        }

        $google2fa = new Google2FA;
        $secret = $google2fa->generateSecretKey(32);
        $recoveryCodes = $this->generateRecoveryCodes(
            (int) config('security.two_factor.recovery_codes_count', 8),
        );
        $hashes = array_map(
            fn (string $code): string => $this->hashRecoveryCode($code),
            $recoveryCodes,
        );

        $user->forceFill([
            'two_factor_secret' => $secret,
            'two_factor_recovery_codes' => $hashes,
            'two_factor_confirmed_at' => null,
        ])->save();

        $this->auditService->log(
            'auth.two_factor_setup',
            $user,
            'user',
            $user->getKey(),
        );

        return [
            'secret' => $secret,
            'otpauthUrl' => $google2fa->getQRCodeUrl(
                'STADIO',
                $user->email,
                $secret,
            ),
            'recoveryCodes' => $recoveryCodes,
        ];
    }

    public function confirm(User $user, string $code): void
    {
        $secret = $user->two_factor_secret;

        if ($secret === null) {
            throw ValidationException::withMessages([
                'code' => ['Inicia la configuración de la verificación en dos pasos.'],
            ]);
        }

        if (! $this->verifyTotp($secret, $code)) {
            throw ValidationException::withMessages([
                'code' => ['El código de verificación no es correcto.'],
            ]);
        }

        $user->forceFill(['two_factor_confirmed_at' => now()])->save();

        $this->auditService->log(
            'auth.two_factor_confirmed',
            $user,
            'user',
            $user->getKey(),
        );
    }

    public function regenerateRecoveryCodes(User $user): array
    {
        if ($user->two_factor_confirmed_at === null || $user->two_factor_secret === null) {
            throw ValidationException::withMessages([
                'twoFactor' => ['Activa la verificación en dos pasos antes de regenerar los códigos.'],
            ]);
        }

        $recoveryCodes = $this->generateRecoveryCodes(
            (int) config('security.two_factor.recovery_codes_count', 8),
        );
        $hashes = array_map(
            fn (string $code): string => $this->hashRecoveryCode($code),
            $recoveryCodes,
        );

        $user->forceFill(['two_factor_recovery_codes' => $hashes])->save();

        $this->auditService->log(
            'auth.two_factor_recovery_codes_regenerated',
            $user,
            'user',
            $user->getKey(),
        );

        return $recoveryCodes;
    }

    public function disable(User $user): void
    {
        if ($user->role === 'admin' && (bool) config('security.two_factor.required_for_admin', true)) {
            throw new AuthorizationException;
        }

        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();

        $this->auditService->log(
            'auth.two_factor_disabled',
            $user,
            'user',
            $user->getKey(),
        );
    }

    public function createChallenge(
        User $user,
        string $context,
        ?string $deviceName = null,
    ): array {
        $user->twoFactorChallenges()
            ->where('context', $context)
            ->whereNull('consumed_at')
            ->update(['consumed_at' => now()]);

        $plainToken = Str::random(64);
        $ttlMinutes = max(1, (int) config('security.two_factor.challenge_ttl_minutes', 5));

        $challenge = $user->twoFactorChallenges()->create([
            'token_hash' => hash('sha256', $plainToken),
            'context' => $context,
            'device_name' => $context === 'token' ? $deviceName : null,
            'expires_at' => now()->addMinutes($ttlMinutes),
            'consumed_at' => null,
            'attempts' => 0,
        ]);

        $this->auditService->log(
            'auth.two_factor_challenge',
            $user,
            'user',
            $user->getKey(),
            ['context' => $context],
        );

        return [
            'challengeToken' => $plainToken,
            'expiresAt' => $challenge->expires_at->toIso8601String(),
            'methods' => ['totp', 'recovery_code'],
        ];
    }

    public function verifyChallenge(string $challengeToken, string $code): array
    {
        $challenge = TwoFactorChallenge::query()
            ->where('token_hash', hash('sha256', $challengeToken))
            ->first();

        if ($challenge === null
            || $challenge->consumed_at !== null
            || now()->greaterThanOrEqualTo($challenge->expires_at)) {
            throw ValidationException::withMessages([
                'challengeToken' => ['El desafío de verificación no es válido o ha caducado.'],
            ]);
        }

        $user = $challenge->user;

        if ($user === null || $user->status !== 'active' || $user->two_factor_secret === null) {
            throw ValidationException::withMessages([
                'challengeToken' => ['El desafío de verificación no es válido o ha caducado.'],
            ]);
        }

        if (! $this->verifyUserCode($user, $code)) {
            $challenge->increment('attempts');
            $challenge->refresh();
            $maxAttempts = max(1, (int) config('security.two_factor.challenge_max_attempts', 5));

            if ($challenge->attempts >= $maxAttempts) {
                $challenge->forceFill(['consumed_at' => now()])->save();
            }

            throw ValidationException::withMessages([
                'code' => ['El código de verificación no es correcto.'],
            ]);
        }

        DB::transaction(function () use ($challenge): void {
            $updated = TwoFactorChallenge::query()
                ->whereKey($challenge->getKey())
                ->whereNull('consumed_at')
                ->update(['consumed_at' => now()]);

            if ($updated === 0) {
                throw ValidationException::withMessages([
                    'challengeToken' => ['El desafío de verificación no es válido o ha caducado.'],
                ]);
            }
        });

        $this->auditService->log(
            'auth.two_factor_verified',
            $user,
            'user',
            $user->getKey(),
            ['context' => $challenge->context],
        );

        return [
            'user' => $user->load('profiles'),
            'context' => $challenge->context,
            'device_name' => $challenge->device_name,
        ];
    }

    private function verifyUserCode(User $user, string $code): bool
    {
        $secret = $user->two_factor_secret;

        if ($secret === null) {
            return false;
        }

        if ($this->verifyTotp($secret, $code)) {
            return true;
        }

        $hash = $this->hashRecoveryCode($code);
        $codes = $user->two_factor_recovery_codes ?? [];

        if (! is_array($codes) || ! in_array($hash, $codes, true)) {
            return false;
        }

        $remaining = array_values(array_filter(
            $codes,
            fn (string $stored): bool => $stored !== $hash,
        ));

        $user->forceFill(['two_factor_recovery_codes' => $remaining])->save();

        return true;
    }

    private function verifyTotp(string $secret, string $code): bool
    {
        if (preg_match('/^\d{6}$/', trim($code)) !== 1) {
            return false;
        }

        $google2fa = new Google2FA;

        return (bool) $google2fa->verifyKey($secret, trim($code), 1);
    }

    private function generateRecoveryCodes(int $count): array
    {
        $codes = [];

        while (count($codes) < max(1, $count)) {
            $left = '';
            $right = '';

            for ($index = 0; $index < 4; $index++) {
                $left .= self::RECOVERY_ALPHABET[random_int(0, strlen(self::RECOVERY_ALPHABET) - 1)];
                $right .= self::RECOVERY_ALPHABET[random_int(0, strlen(self::RECOVERY_ALPHABET) - 1)];
            }

            $code = $left.'-'.$right;
            if (! in_array($code, $codes, true)) {
                $codes[] = $code;
            }
        }

        return $codes;
    }

    private function hashRecoveryCode(string $code): string
    {
        $normalized = strtoupper(str_replace(['-', ' '], '', trim($code)));

        return hash('sha256', $normalized);
    }
}
