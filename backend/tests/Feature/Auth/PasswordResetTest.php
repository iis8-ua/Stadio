<?php

namespace Tests\Feature\Auth;

use App\Models\AccountActionToken;
use App\Models\User;
use App\Notifications\ResetPasswordNotification;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(ValidateCsrfToken::class);
        Notification::fake();
        config(['security.rate_limits.password_reset_per_minute' => 5]);
    }

    private function resetTokenFor(User $user): array
    {
        $notification = Notification::sent($user, ResetPasswordNotification::class)->last();
        $this->assertInstanceOf(ResetPasswordNotification::class, $notification);

        $query = parse_url($notification->resetUrl, PHP_URL_QUERY);
        parse_str((string) $query, $parameters);

        return [$parameters, $notification];
    }

    private function createResetToken(User $user, string $plainToken, ?\DateTimeInterface $expiresAt = null): AccountActionToken
    {
        return AccountActionToken::factory()->for($user)->create([
            'type' => 'password_reset',
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => $expiresAt ?? now()->addHour(),
            'used_at' => null,
        ]);
    }

    public function test_forgot_password_is_generic_and_sends_mail_without_plain_password(): void
    {
        $user = User::factory()->create([
            'email' => 'cliente@stadio.test',
            'password' => 'ClaveActual9',
            'status' => 'active',
        ]);

        $this->postJson('/api/auth/forgot-password', [
            'email' => 'cliente@stadio.test',
        ])->assertNoContent();

        $this->postJson('/api/auth/forgot-password', [
            'email' => 'noexiste@stadio.test',
        ])->assertNoContent();

        Notification::assertSentToTimes($user, ResetPasswordNotification::class, 1);
        Notification::assertCount(1);

        [$parameters, $notification] = $this->resetTokenFor($user);
        $token = (string) ($parameters['token'] ?? '');
        $this->assertNotSame('', $token);
        $this->assertSame('cliente@stadio.test', $parameters['email'] ?? null);
        $this->assertStringStartsWith(
            rtrim((string) config('app.frontend_url'), '/').'/reset-password?',
            $notification->resetUrl,
        );

        $mail = $notification->toMail($user)->render();
        $this->assertStringNotContainsString('ClaveActual9', $mail);
        $this->assertStringContainsString('Restablecer contraseña', $mail);

        $actionToken = AccountActionToken::query()
            ->where('user_id', $user->id)
            ->where('type', 'password_reset')
            ->first();
        $this->assertNotNull($actionToken);
        $this->assertSame(hash('sha256', $token), $actionToken->token_hash);
        $this->assertNull($actionToken->used_at);
        $this->assertTrue($actionToken->expires_at->isFuture());

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.password_reset_requested',
        ]);
    }

    public function test_valid_token_resets_password_and_allows_login_with_new_password(): void
    {
        $user = User::factory()->create([
            'email' => 'cliente@stadio.test',
            'password' => 'Password1',
            'status' => 'active',
        ]);
        $token = 'token-reset-valido';
        $actionToken = $this->createResetToken($user, $token);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'cliente@stadio.test',
            'token' => $token,
            'password' => 'NuevaClave2',
            'passwordConfirmation' => 'NuevaClave2',
        ])->assertNoContent();

        $user->refresh();
        $actionToken->refresh();
        $this->assertTrue(Hash::check('NuevaClave2', $user->password));
        $this->assertFalse(Hash::check('Password1', $user->password));
        $this->assertNotNull($actionToken->used_at);

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.password_reset',
        ]);

        $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/login',
            'Accept' => 'application/json',
        ])->postJson('/api/auth/login', [
            'email' => 'cliente@stadio.test',
            'password' => 'NuevaClave2',
        ])->assertOk();
    }

    public function test_expired_reused_and_invalid_tokens_do_not_modify_password(): void
    {
        $expiredUser = User::factory()->create([
            'email' => 'caducado@stadio.test',
            'password' => 'Password1',
            'status' => 'active',
        ]);
        $expiredToken = $this->createResetToken($expiredUser, 'token-caducado', now()->subMinute());

        $this->postJson('/api/auth/reset-password', [
            'email' => 'caducado@stadio.test',
            'token' => 'token-caducado',
            'password' => 'NuevaClave2',
            'passwordConfirmation' => 'NuevaClave2',
        ])->assertStatus(422)->assertJsonValidationErrors('token');

        $expiredUser->refresh();
        $expiredToken->refresh();
        $this->assertTrue(Hash::check('Password1', $expiredUser->password));
        $this->assertNull($expiredToken->used_at);

        $reusedUser = User::factory()->create([
            'email' => 'reutilizado@stadio.test',
            'password' => 'Password1',
            'status' => 'active',
        ]);
        $reusedToken = 'token-un-solo-uso';
        $this->createResetToken($reusedUser, $reusedToken);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'reutilizado@stadio.test',
            'token' => $reusedToken,
            'password' => 'PrimeraClave2',
            'passwordConfirmation' => 'PrimeraClave2',
        ])->assertNoContent();

        $this->postJson('/api/auth/reset-password', [
            'email' => 'reutilizado@stadio.test',
            'token' => $reusedToken,
            'password' => 'SegundaClave3',
            'passwordConfirmation' => 'SegundaClave3',
        ])->assertStatus(422)->assertJsonValidationErrors('token');

        $reusedUser->refresh();
        $this->assertTrue(Hash::check('PrimeraClave2', $reusedUser->password));
        $this->assertFalse(Hash::check('SegundaClave3', $reusedUser->password));

        $invalidUser = User::factory()->create([
            'email' => 'invalido@stadio.test',
            'password' => 'Password1',
            'status' => 'active',
        ]);

        $this->postJson('/api/auth/reset-password', [
            'email' => 'invalido@stadio.test',
            'token' => 'token-inexistente',
            'password' => 'NuevaClave2',
            'passwordConfirmation' => 'NuevaClave2',
        ])->assertStatus(422)->assertJsonValidationErrors('token');

        $invalidUser->refresh();
        $this->assertTrue(Hash::check('Password1', $invalidUser->password));
    }

    public function test_password_policy_and_confirmation_are_validated_before_consuming_token(): void
    {
        $user = User::factory()->create([
            'email' => 'cliente@stadio.test',
            'password' => 'Password1',
            'status' => 'active',
        ]);
        $token = 'token-reset-valido';
        $actionToken = $this->createResetToken($user, $token);

        $invalidCases = [
            ['short1A', 'short1A'],
            ['password1', 'password1'],
            ['PASSWORD1', 'PASSWORD1'],
            ['Password', 'Password'],
            ['NuevaClave2', 'OtraClave2'],
        ];

        foreach ($invalidCases as [$password, $confirmation]) {
            $this->postJson('/api/auth/reset-password', [
                'email' => 'cliente@stadio.test',
                'token' => $token,
                'password' => $password,
                'passwordConfirmation' => $confirmation,
            ])->assertStatus(422)->assertJsonValidationErrors('password');
        }

        $user->refresh();
        $actionToken->refresh();
        $this->assertTrue(Hash::check('Password1', $user->password));
        $this->assertNull($actionToken->used_at);
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'auth.password_reset',
        ]);
    }

    public function test_forgot_password_and_reset_password_are_rate_limited(): void
    {
        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/auth/forgot-password', [
                'email' => 'nadie@stadio.test',
            ])->assertNoContent();
        }

        $this->postJson('/api/auth/forgot-password', [
            'email' => 'nadie@stadio.test',
        ])->assertStatus(429)->assertJsonPath('code', 'TOO_MANY_REQUESTS');

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/auth/reset-password', [
                'email' => 'otro@stadio.test',
                'token' => 'token-invalido',
                'password' => 'NuevaClave2',
                'passwordConfirmation' => 'NuevaClave2',
            ])->assertStatus(422);
        }

        $this->postJson('/api/auth/reset-password', [
            'email' => 'otro@stadio.test',
            'token' => 'token-invalido',
            'password' => 'NuevaClave2',
            'passwordConfirmation' => 'NuevaClave2',
        ])->assertStatus(429)->assertJsonPath('code', 'TOO_MANY_REQUESTS');
    }
}
