<?php

namespace Tests\Feature\Auth;

use App\Models\AuditLog;
use App\Models\TwoFactorChallenge;
use App\Models\User;
use App\Services\Auth\TwoFactorService;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\PersonalAccessToken;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class BearerTokenTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(ValidateCsrfToken::class);
        config([
            'security.rate_limits.token_per_minute' => 10,
            'security.tokens.ability' => 'api:access',
            'security.tokens.expiration_minutes' => 43200,
        ]);
    }

    private function tokenRequest(array $payload)
    {
        return $this->postJson('/api/auth/token', $payload);
    }

    private function bearerHeaders(string $token): array
    {
        return [
            'Authorization' => 'Bearer '.$token,
            'Accept' => 'application/json',
        ];
    }

    public function test_token_login_returns_201_with_minimal_ability_expiration_and_access_to_me(): void
    {
        $user = User::factory()->create([
            'email' => 'movil@stadio.test',
            'role' => 'client',
        ]);

        $response = $this->tokenRequest([
            'email' => 'movil@stadio.test',
            'password' => 'password',
            'deviceName' => 'iPhone 15',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.id', (string) $user->id)
            ->assertJsonPath('user.email', 'movil@stadio.test')
            ->assertJsonPath('token', fn ($token) => is_string($token) && $token !== '');

        $plainTextToken = $response->json('token');
        $accessToken = PersonalAccessToken::findToken($plainTextToken);

        $this->assertNotNull($accessToken);
        $this->assertSame($user->id, $accessToken->tokenable_id);
        $this->assertSame('iPhone 15', $accessToken->name);
        $this->assertSame(['api:access'], $accessToken->abilities);
        $this->assertTrue($accessToken->can('api:access'));
        $this->assertFalse($accessToken->can('admin'));
        $this->assertNotNull($accessToken->expires_at);
        $this->assertEqualsWithDelta(
            now()->addDays(30)->timestamp,
            $accessToken->expires_at->timestamp,
            120,
        );

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.login',
        ]);
        $loginAudit = AuditLog::query()
            ->where('user_id', $user->id)
            ->where('action', 'auth.login')
            ->latest('id')
            ->first();
        $this->assertSame('token', $loginAudit?->details['channel'] ?? null);

        $this->withHeaders($this->bearerHeaders($plainTextToken))
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('email', 'movil@stadio.test');
    }

    public function test_token_login_validates_payload_credentials_and_account_status(): void
    {
        $this->tokenRequest([])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password', 'deviceName']);

        $this->tokenRequest([
            'email' => 'no-es-email',
            'password' => 'password',
            'deviceName' => 'Tablet',
        ])->assertStatus(422)->assertJsonValidationErrors('email');

        $this->tokenRequest([
            'email' => 'cliente@stadio.test',
            'password' => 'password',
            'deviceName' => '',
        ])->assertStatus(422)->assertJsonValidationErrors('deviceName');

        User::factory()->create(['email' => 'cliente@stadio.test']);
        $wrongPassword = $this->tokenRequest([
            'email' => 'cliente@stadio.test',
            'password' => 'incorrecta',
            'deviceName' => 'Tablet',
        ]);
        $unknownEmail = $this->tokenRequest([
            'email' => 'nadie@stadio.test',
            'password' => 'password',
            'deviceName' => 'Tablet',
        ]);

        $wrongPassword->assertStatus(422)->assertJsonStructure(['message']);
        $unknownEmail->assertStatus(422)->assertJsonStructure(['message']);
        $this->assertSame($wrongPassword->json('message'), $unknownEmail->json('message'));

        $pending = User::factory()->pendingActivation()->create(['email' => 'pendiente@stadio.test']);
        $disabled = User::factory()->disabled()->create(['email' => 'desactivado@stadio.test']);

        $this->tokenRequest([
            'email' => 'pendiente@stadio.test',
            'password' => 'password',
            'deviceName' => 'Tablet',
        ])->assertStatus(422)->assertJsonStructure(['message']);
        $this->tokenRequest([
            'email' => 'desactivado@stadio.test',
            'password' => 'password',
            'deviceName' => 'Tablet',
        ])->assertStatus(422)->assertJsonStructure(['message']);

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->assertNotNull($pending);
        $this->assertNotNull($disabled);
    }

    public function test_token_login_is_rate_limited(): void
    {
        config(['security.rate_limits.token_per_minute' => 3]);
        User::factory()->create(['email' => 'cliente@stadio.test']);

        for ($attempt = 1; $attempt <= 3; $attempt++) {
            $this->tokenRequest([
                'email' => 'cliente@stadio.test',
                'password' => 'incorrecta',
                'deviceName' => 'Tablet',
            ])->assertStatus(422);
        }

        $this->tokenRequest([
            'email' => 'cliente@stadio.test',
            'password' => 'incorrecta',
            'deviceName' => 'Tablet',
        ])->assertStatus(429)->assertJsonPath('code', 'TOO_MANY_REQUESTS');
    }

    public function test_logout_revokes_current_token_and_revoked_expired_or_manipulated_tokens_are_rejected(): void
    {
        $user = User::factory()->create([
            'email' => 'movil@stadio.test',
            'role' => 'client',
        ]);

        $firstToken = $this->tokenRequest([
            'email' => 'movil@stadio.test',
            'password' => 'password',
            'deviceName' => 'Móvil 1',
        ])->assertCreated()->json('token');
        $secondToken = $this->tokenRequest([
            'email' => 'movil@stadio.test',
            'password' => 'password',
            'deviceName' => 'Móvil 2',
        ])->assertCreated()->json('token');

        $firstRecord = PersonalAccessToken::findToken($firstToken);
        $secondRecord = PersonalAccessToken::findToken($secondToken);
        $this->assertNotNull($firstRecord);
        $this->assertNotNull($secondRecord);

        $this->withHeaders($this->bearerHeaders($firstToken))
            ->postJson('/api/auth/logout')
            ->assertNoContent();

        $this->assertDatabaseMissing('personal_access_tokens', ['id' => $firstRecord->id]);
        $this->assertDatabaseHas('personal_access_tokens', ['id' => $secondRecord->id]);

        $this->app['auth']->forgetGuards();

        $this->withHeaders($this->bearerHeaders($firstToken))
            ->getJson('/api/me')
            ->assertUnauthorized();

        $this->withHeaders($this->bearerHeaders($secondToken))
            ->getJson('/api/me')
            ->assertOk();

        $secondRecord->forceFill(['expires_at' => now()->subMinute()])->save();
        $this->app['auth']->forgetGuards();

        $this->withHeaders($this->bearerHeaders($secondToken))
            ->getJson('/api/me')
            ->assertUnauthorized();

        $this->withHeaders($this->bearerHeaders('token-manipulado'))
            ->getJson('/api/me')
            ->assertUnauthorized();
    }

    public function test_token_context_two_factor_challenge_returns_bearer_token_after_verification(): void
    {
        $admin = User::factory()->admin()->create(['email' => 'admin@stadio.test']);
        $twoFactorService = app(TwoFactorService::class);
        $setup = $twoFactorService->setup($admin);
        $twoFactorService->confirm(
            $admin->refresh(),
            (new Google2FA)->getCurrentOtp($setup['secret']),
        );

        $challengeResponse = $this->tokenRequest([
            'email' => 'admin@stadio.test',
            'password' => 'password',
            'deviceName' => 'Tablet Admin',
        ]);

        $challengeResponse->assertStatus(202)
            ->assertJsonStructure(['challengeToken', 'expiresAt', 'methods']);

        $challenge = TwoFactorChallenge::query()->first();
        $this->assertNotNull($challenge);
        $this->assertSame('token', $challenge->context);
        $this->assertSame('Tablet Admin', $challenge->device_name);

        $verify = $this->postJson('/api/auth/2fa/verify', [
            'challengeToken' => $challengeResponse->json('challengeToken'),
            'code' => (new Google2FA)->getCurrentOtp($setup['secret']),
        ]);

        $verify->assertOk()
            ->assertJsonPath('user.id', (string) $admin->id)
            ->assertJsonPath('token', fn ($value) => is_string($value) && $value !== '');

        $plainTextToken = $verify->json('token');
        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $admin->id,
            'name' => 'Tablet Admin',
        ]);
        $this->withHeaders($this->bearerHeaders($plainTextToken))
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('role', 'admin');

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_verified',
        ]);
        $verifiedAudit = AuditLog::query()
            ->where('user_id', $admin->id)
            ->where('action', 'auth.two_factor_verified')
            ->latest('id')
            ->first();
        $this->assertSame(
            'token',
            $verifiedAudit?->details['context'] ?? null,
        );
        $this->assertSame(1, DB::table('two_factor_challenges')->whereNotNull('consumed_at')->count());
    }
}
