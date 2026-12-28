<?php

namespace Tests\Unit\Auth;

use App\Models\AuditLog;
use App\Models\TwoFactorChallenge;
use App\Models\User;
use App\Services\Auth\TwoFactorService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class TwoFactorServiceTest extends TestCase
{
    use RefreshDatabase;

    private TwoFactorService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->service = app(TwoFactorService::class);
    }

    private function enableTwoFactor(User $user): array
    {
        $setup = $this->service->setup($user);
        $code = (new Google2FA)->getCurrentOtp($setup['secret']);
        $this->service->confirm($user->refresh(), $code);

        return [$user->refresh(), $setup];
    }

    public function test_setup_generates_secret_otpauth_url_and_encrypted_recovery_codes(): void
    {
        $user = User::factory()->admin()->create();

        $setup = $this->service->setup($user);

        $this->assertNotEmpty($setup['secret']);
        $this->assertStringStartsWith(
            'otpauth://totp/STADIO:',
            $setup['otpauthUrl'],
        );
        $this->assertStringContainsString('secret='.$setup['secret'], $setup['otpauthUrl']);
        $this->assertCount(8, $setup['recoveryCodes']);

        foreach ($setup['recoveryCodes'] as $code) {
            $this->assertMatchesRegularExpression('/^[A-Z2-9]{4}-[A-Z2-9]{4}$/', $code);
        }

        $user->refresh();
        $this->assertSame($setup['secret'], $user->two_factor_secret);
        $this->assertNull($user->two_factor_confirmed_at);
        $this->assertCount(8, $user->two_factor_recovery_codes);
        $this->assertNotContains($setup['recoveryCodes'][0], $user->two_factor_recovery_codes);
        $this->assertContains(hash('sha256', str_replace('-', '', $setup['recoveryCodes'][0])), $user->two_factor_recovery_codes);

        $rawSecret = DB::table('users')->where('id', $user->id)->value('two_factor_secret');
        $rawCodes = DB::table('users')->where('id', $user->id)->value('two_factor_recovery_codes');
        $this->assertStringNotContainsString($setup['secret'], (string) $rawSecret);
        $this->assertStringNotContainsString($setup['recoveryCodes'][0], (string) $rawCodes);

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.two_factor_setup',
        ]);
    }

    public function test_confirm_validates_totp_code(): void
    {
        $user = User::factory()->admin()->create();
        $setup = $this->service->setup($user);
        $google2fa = new Google2FA;

        try {
            $this->service->confirm($user, '000000');
            $this->fail('Debía rechazar un código incorrecto.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('code', $exception->errors());
        }

        $this->assertNull($user->refresh()->two_factor_confirmed_at);

        $this->service->confirm(
            $user,
            $google2fa->getCurrentOtp($setup['secret']),
        );

        $this->assertNotNull($user->refresh()->two_factor_confirmed_at);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.two_factor_confirmed',
        ]);
    }

    public function test_challenge_with_totp_is_single_use_and_rejects_expired(): void
    {
        [$user, $setup] = $this->enableTwoFactor(User::factory()->admin()->create());
        $google2fa = new Google2FA;

        $challenge = $this->service->createChallenge($user, 'web');

        $this->assertNotEmpty($challenge['challengeToken']);
        $this->assertSame(['totp', 'recovery_code'], $challenge['methods']);
        $this->assertTrue($this->service->requiresTwoFactor($user));

        $result = $this->service->verifyChallenge(
            $challenge['challengeToken'],
            $google2fa->getCurrentOtp($setup['secret']),
        );

        $this->assertSame($user->id, $result['user']->id);
        $this->assertSame('web', $result['context']);

        $record = TwoFactorChallenge::query()->first();
        $this->assertNotNull($record->consumed_at);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.two_factor_verified',
        ]);

        try {
            $this->service->verifyChallenge(
                $challenge['challengeToken'],
                $google2fa->getCurrentOtp($setup['secret']),
            );
            $this->fail('Debía rechazar un desafío consumido.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('challengeToken', $exception->errors());
        }

        $expiredPlain = 'challenge-caducado';
        $expired = TwoFactorChallenge::factory()->for($user)->create([
            'token_hash' => hash('sha256', $expiredPlain),
            'context' => 'web',
            'expires_at' => now()->subMinute(),
        ]);

        try {
            $this->service->verifyChallenge(
                $expiredPlain,
                $google2fa->getCurrentOtp($setup['secret']),
            );
            $this->fail('No debía aceptar un desafío caducado.');
        } catch (ValidationException) {
            $this->assertNull($expired->refresh()->consumed_at);
        }
    }

    public function test_recovery_code_is_consumed_after_single_use(): void
    {
        [$user, $setup] = $this->enableTwoFactor(User::factory()->admin()->create());
        $firstCode = $setup['recoveryCodes'][0];
        $secondCode = $setup['recoveryCodes'][1];

        $firstChallenge = $this->service->createChallenge($user, 'web');
        $result = $this->service->verifyChallenge(
            $firstChallenge['challengeToken'],
            $firstCode,
        );

        $this->assertSame($user->id, $result['user']->id);
        $this->assertCount(7, $user->refresh()->two_factor_recovery_codes);

        $reuseChallenge = $this->service->createChallenge($user, 'web');

        try {
            $this->service->verifyChallenge($reuseChallenge['challengeToken'], $firstCode);
            $this->fail('El código de recuperación no debía reutilizarse.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('code', $exception->errors());
        }

        $secondChallenge = $this->service->createChallenge($user, 'web');
        $secondResult = $this->service->verifyChallenge(
            $secondChallenge['challengeToken'],
            $secondCode,
        );
        $this->assertSame($user->id, $secondResult['user']->id);
    }

    public function test_challenge_is_invalidated_after_max_attempts(): void
    {
        [$user] = $this->enableTwoFactor(User::factory()->admin()->create());
        config(['security.two_factor.challenge_max_attempts' => 3]);
        $challenge = $this->service->createChallenge($user, 'web');

        for ($attempt = 1; $attempt <= 3; $attempt++) {
            try {
                $this->service->verifyChallenge($challenge['challengeToken'], '000000');
            } catch (ValidationException $exception) {
                $this->assertArrayHasKey('code', $exception->errors());
            }
        }

        $record = TwoFactorChallenge::query()->first();
        $this->assertSame(3, $record->attempts);
        $this->assertNotNull($record->consumed_at);

        try {
            $this->service->verifyChallenge($challenge['challengeToken'], '000000');
            $this->fail('El desafío debía estar invalidado.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('challengeToken', $exception->errors());
        }
    }

    public function test_regenerate_recovery_codes_invalidates_previous_codes(): void
    {
        [$user, $setup] = $this->enableTwoFactor(User::factory()->admin()->create());
        $oldCode = $setup['recoveryCodes'][0];

        $newCodes = $this->service->regenerateRecoveryCodes($user);

        $this->assertCount(8, $newCodes);
        $this->assertNotContains($oldCode, $newCodes);

        $oldChallenge = $this->service->createChallenge($user, 'web');
        try {
            $this->service->verifyChallenge($oldChallenge['challengeToken'], $oldCode);
            $this->fail('El código antiguo debía quedar invalidado.');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('code', $exception->errors());
        }

        $newChallenge = $this->service->createChallenge($user->refresh(), 'web');
        $result = $this->service->verifyChallenge(
            $newChallenge['challengeToken'],
            $newCodes[0],
        );
        $this->assertSame($user->id, $result['user']->id);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.two_factor_recovery_codes_regenerated',
        ]);
    }

    public function test_disable_respects_admin_policy_and_clears_secrets_when_allowed(): void
    {
        [$admin] = $this->enableTwoFactor(User::factory()->admin()->create());

        config(['security.two_factor.required_for_admin' => true]);

        try {
            $this->service->disable($admin);
            $this->fail('No debía permitir desactivar 2FA obligatoria.');
        } catch (AuthorizationException) {
            $this->assertNotNull($admin->refresh()->two_factor_confirmed_at);
        }

        config(['security.two_factor.required_for_admin' => false]);
        $this->service->disable($admin);

        $admin->refresh();
        $this->assertNull($admin->two_factor_secret);
        $this->assertNull($admin->two_factor_recovery_codes);
        $this->assertNull($admin->two_factor_confirmed_at);
        $this->assertSame(1, AuditLog::query()->where('action', 'auth.two_factor_disabled')->count());
    }
}
