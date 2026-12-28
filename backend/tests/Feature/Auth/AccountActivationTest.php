<?php

namespace Tests\Feature\Auth;

use App\Models\AccountActionToken;
use App\Models\User;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AccountActivationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(ValidateCsrfToken::class);
        config(['security.rate_limits.activation_per_minute' => 5]);
    }

    private function createActivationToken(
        User $user,
        string $plainToken = 'token-activacion-valido',
        ?\DateTimeInterface $expiresAt = null,
    ): AccountActionToken {
        return AccountActionToken::factory()->for($user)->create([
            'type' => 'activation',
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => $expiresAt ?? now()->addDay(),
            'used_at' => null,
        ]);
    }

    private function activate(string $token, string $password = 'Password1', string $confirmation = 'Password1')
    {
        return $this->postJson('/api/auth/activate-account', [
            'token' => $token,
            'password' => $password,
            'passwordConfirmation' => $confirmation,
        ]);
    }

    private function statefulHeaders(): array
    {
        return [
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/login',
            'Accept' => 'application/json',
        ];
    }

    public function test_valid_token_activates_account_and_allows_login(): void
    {
        $user = User::factory()->pendingActivation()->create([
            'email' => 'nuevo@stadio.test',
        ]);
        $token = 'token-activacion-valido';
        $actionToken = $this->createActivationToken($user, $token);

        $this->activate($token)->assertNoContent();

        $user->refresh();
        $this->assertSame('active', $user->status);
        $this->assertTrue(Hash::check('Password1', $user->password));

        $actionToken->refresh();
        $this->assertNotNull($actionToken->used_at);

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'account.activated',
        ]);

        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/auth/login', [
                'email' => 'nuevo@stadio.test',
                'password' => 'Password1',
            ])
            ->assertOk();
    }

    public function test_password_must_comply_with_policy_and_confirmation(): void
    {
        $user = User::factory()->pendingActivation()->create([
            'email' => 'nuevo@stadio.test',
        ]);
        $token = 'token-activacion-valido';
        $actionToken = $this->createActivationToken($user, $token);
        $originalHash = $user->password;

        $invalidCases = [
            ['short1A', 'short1A'],
            ['password1', 'password1'],
            ['PASSWORD1', 'PASSWORD1'],
            ['Password', 'Password'],
            ['Password1', 'Password2'],
        ];

        foreach ($invalidCases as [$password, $confirmation]) {
            $this->activate($token, $password, $confirmation)
                ->assertStatus(422)
                ->assertJsonValidationErrors('password');
        }

        $user->refresh();
        $actionToken->refresh();
        $this->assertSame('pending_activation', $user->status);
        $this->assertSame($originalHash, $user->password);
        $this->assertNull($actionToken->used_at);
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'account.activated',
        ]);
    }

    public function test_expired_reused_and_invalid_tokens_are_rejected_without_modifying_account(): void
    {
        $expiredUser = User::factory()->pendingActivation()->create([
            'email' => 'caducado@stadio.test',
        ]);
        $expiredToken = $this->createActivationToken(
            $expiredUser,
            'token-caducado',
            now()->subMinute(),
        );

        $this->activate('token-caducado')->assertStatus(422)->assertJsonValidationErrors('token');
        $expiredUser->refresh();
        $expiredToken->refresh();
        $this->assertSame('pending_activation', $expiredUser->status);
        $this->assertNull($expiredToken->used_at);

        $validUser = User::factory()->pendingActivation()->create([
            'email' => 'valido@stadio.test',
        ]);
        $validToken = 'token-valido-un-solo-uso';
        $this->createActivationToken($validUser, $validToken);

        $this->activate($validToken)->assertNoContent();
        $validUser->refresh();
        $activatedHash = $validUser->password;

        $reuse = $this->activate($validToken, 'OtraClave2', 'OtraClave2');
        $reuse->assertStatus(422)->assertJsonValidationErrors('token');
        $validUser->refresh();
        $this->assertSame('active', $validUser->status);
        $this->assertSame($activatedHash, $validUser->password);

        $this->activate('token-inexistente')->assertStatus(422)->assertJsonValidationErrors('token');
        $this->assertDatabaseCount('audit_logs', 1);
    }

    public function test_activation_is_rate_limited(): void
    {
        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->activate('token-invalido')->assertStatus(422);
        }

        $this->activate('token-invalido')
            ->assertStatus(429)
            ->assertJsonPath('code', 'TOO_MANY_REQUESTS');
    }

    public function test_pending_account_cannot_login_before_activation(): void
    {
        $user = User::factory()->pendingActivation()->create([
            'email' => 'pendiente@stadio.test',
        ]);
        $this->createActivationToken($user);

        $this->withHeaders($this->statefulHeaders())
            ->postJson('/api/auth/login', [
                'email' => 'pendiente@stadio.test',
                'password' => 'Password1',
            ])
            ->assertStatus(422)
            ->assertJsonStructure(['message']);

        $this->assertGuest('web');
    }
}
