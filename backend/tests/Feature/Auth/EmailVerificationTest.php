<?php

namespace Tests\Feature\Auth;

use App\Models\AccountActionToken;
use App\Models\User;
use App\Notifications\VerifyEmailNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        config(['security.rate_limits.verification_per_minute' => 5]);
    }

    private function createVerificationToken(User $user, string $plainToken, ?\DateTimeInterface $expiresAt = null): AccountActionToken
    {
        return AccountActionToken::factory()->for($user)->create([
            'type' => 'email_verification',
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => $expiresAt ?? now()->addDay(),
            'used_at' => null,
        ]);
    }

    public function test_valid_token_verifies_email_once_and_audits(): void
    {
        $user = User::factory()->unverified()->create(['role' => 'client']);
        $token = 'token-verificacion-valido';
        $actionToken = $this->createVerificationToken($user, $token);

        $this->postJson('/api/auth/verify-email', ['token' => $token])->assertNoContent();

        $user->refresh();
        $actionToken->refresh();
        $this->assertNotNull($user->email_verified_at);
        $this->assertNotNull($actionToken->used_at);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.email_verified',
        ]);

        $this->postJson('/api/auth/verify-email', ['token' => $token])
            ->assertStatus(422)
            ->assertJsonValidationErrors('token');
    }

    public function test_invalid_and_expired_tokens_do_not_verify_email(): void
    {
        $user = User::factory()->unverified()->create(['role' => 'client']);
        $expiredToken = $this->createVerificationToken($user, 'token-caducado', now()->subMinute());

        $this->postJson('/api/auth/verify-email', ['token' => 'token-caducado'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('token');

        $user->refresh();
        $expiredToken->refresh();
        $this->assertNull($user->email_verified_at);
        $this->assertNull($expiredToken->used_at);

        $this->postJson('/api/auth/verify-email', ['token' => 'token-inexistente'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('token');

        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.email_verified',
        ]);
    }

    public function test_client_can_resend_verification_and_previous_token_is_invalidated(): void
    {
        $user = User::factory()->unverified()->create(['role' => 'client']);
        Sanctum::actingAs($user);

        $this->postJson('/api/auth/resend-verification')->assertNoContent();

        Notification::assertSentToTimes($user, VerifyEmailNotification::class, 1);
        $notification = Notification::sent($user, VerifyEmailNotification::class)->last();
        $this->assertInstanceOf(VerifyEmailNotification::class, $notification);
        parse_str((string) parse_url($notification->verifyUrl, PHP_URL_QUERY), $parameters);
        $firstToken = (string) ($parameters['token'] ?? '');
        $this->assertNotSame('', $firstToken);

        $firstRecord = AccountActionToken::query()
            ->where('user_id', $user->id)
            ->where('type', 'email_verification')
            ->first();
        $this->assertNotNull($firstRecord);
        $this->assertSame(hash('sha256', $firstToken), $firstRecord->token_hash);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.email_verification_resent',
        ]);

        $this->postJson('/api/auth/resend-verification')->assertNoContent();

        $firstRecord->refresh();
        $this->assertNotNull($firstRecord->used_at);
        Notification::assertSentToTimes($user, VerifyEmailNotification::class, 2);
        $this->assertDatabaseCount('account_action_tokens', 2);
    }

    public function test_resend_verification_is_restricted_to_unverified_clients(): void
    {
        $this->postJson('/api/auth/resend-verification')->assertUnauthorized();

        $trainer = User::factory()->unverified()->create(['role' => 'trainer']);
        Sanctum::actingAs($trainer);
        $this->postJson('/api/auth/resend-verification')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');

        $this->app['auth']->forgetGuards();

        $verifiedClient = User::factory()->create([
            'role' => 'client',
            'email_verified_at' => now(),
        ]);
        Sanctum::actingAs($verifiedClient);
        $this->postJson('/api/auth/resend-verification')->assertNoContent();
        Notification::assertNothingSent();
    }

    public function test_verification_and_resend_are_rate_limited(): void
    {
        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/auth/verify-email', ['token' => 'token-invalido'])
                ->assertStatus(422);
        }

        $this->postJson('/api/auth/verify-email', ['token' => 'token-invalido'])
            ->assertStatus(429)
            ->assertJsonPath('code', 'TOO_MANY_REQUESTS');

        $user = User::factory()->unverified()->create(['role' => 'client']);
        Sanctum::actingAs($user);

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/auth/resend-verification')->assertNoContent();
        }

        $this->postJson('/api/auth/resend-verification')
            ->assertStatus(429)
            ->assertJsonPath('code', 'TOO_MANY_REQUESTS');
    }
}
