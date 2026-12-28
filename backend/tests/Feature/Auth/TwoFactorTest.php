<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Services\Auth\TwoFactorService;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class TwoFactorTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(ValidateCsrfToken::class);
        Notification::fake();
        config([
            'security.two_factor.required_for_admin' => true,
            'security.rate_limits.login_per_minute' => 5,
            'security.rate_limits.two_factor_per_minute' => 5,
            'security.rate_limits.token_per_minute' => 10,
        ]);
    }

    private function adminWithTwoFactor(): array
    {
        $admin = User::factory()->admin()->create([
            'email' => 'admin@stadio.test',
        ]);
        $service = app(TwoFactorService::class);
        $setup = $service->setup($admin);
        $code = (new Google2FA)->getCurrentOtp($setup['secret']);
        $service->confirm($admin->refresh(), $code);

        return [$admin->refresh(), $setup];
    }

    private function statefulHeaders(): array
    {
        return [
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/login',
            'Accept' => 'application/json',
        ];
    }

    public function test_admin_login_returns_challenge_and_verify_completes_web_session(): void
    {
        [$admin, $setup] = $this->adminWithTwoFactor();

        $login = $this->withHeaders($this->statefulHeaders())->postJson('/api/auth/login', [
            'email' => 'admin@stadio.test',
            'password' => 'password',
        ]);

        $login->assertStatus(202)
            ->assertJsonStructure(['challengeToken', 'expiresAt', 'methods']);
        $this->assertGuest('web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_challenge',
        ]);

        $challengeToken = $login->json('challengeToken');
        $code = (new Google2FA)->getCurrentOtp($setup['secret']);

        $verify = $this->postJson('/api/auth/2fa/verify', [
            'challengeToken' => $challengeToken,
            'code' => $code,
        ]);

        $verify->assertOk()
            ->assertJsonPath('user.id', (string) $admin->id)
            ->assertJsonPath('user.role', 'admin')
            ->assertJsonPath('token', null);
        $this->assertAuthenticatedAs($admin, 'web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_verified',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.login',
        ]);

        $this->postJson('/api/auth/2fa/verify', [
            'challengeToken' => $challengeToken,
            'code' => $code,
        ])->assertStatus(422)->assertJsonValidationErrors('challengeToken');
    }

    public function test_two_factor_verify_rejects_invalid_code_and_rate_limits(): void
    {
        [$admin] = $this->adminWithTwoFactor();
        $login = $this->withHeaders($this->statefulHeaders())->postJson('/api/auth/login', [
            'email' => 'admin@stadio.test',
            'password' => 'password',
        ])->assertStatus(202);
        $challengeToken = $login->json('challengeToken');

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/auth/2fa/verify', [
                'challengeToken' => $challengeToken,
                'code' => '000000',
            ])->assertStatus(422)->assertJsonValidationErrors('code');
        }

        $this->postJson('/api/auth/2fa/verify', [
            'challengeToken' => $challengeToken,
            'code' => '000000',
        ])->assertStatus(429)->assertJsonPath('code', 'TOO_MANY_REQUESTS');
    }

    public function test_token_login_emits_bearer_token_and_admin_token_login_uses_two_factor(): void
    {
        $client = User::factory()->create([
            'email' => 'cliente@stadio.test',
            'role' => 'client',
        ]);

        $clientLogin = $this->postJson('/api/auth/token', [
            'email' => 'cliente@stadio.test',
            'password' => 'password',
            'deviceName' => 'iPhone cliente',
        ]);

        $clientLogin->assertCreated()
            ->assertJsonPath('user.email', 'cliente@stadio.test')
            ->assertJsonPath('token', fn ($token) => is_string($token) && $token !== '');

        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $client->id,
            'name' => 'iPhone cliente',
        ]);
        $token = $clientLogin->json('token');
        $storedAbilities = json_decode(
            (string) DB::table('personal_access_tokens')
                ->where('tokenable_id', $client->id)
                ->value('abilities'),
            true,
        );
        $this->assertSame(['api:access'], $storedAbilities);

        $this->withHeaders([
            'Authorization' => 'Bearer '.$token,
            'Accept' => 'application/json',
        ])->getJson('/api/me')->assertOk()->assertJsonPath('email', 'cliente@stadio.test');

        [$admin, $setup] = $this->adminWithTwoFactor();

        $adminLogin = $this->postJson('/api/auth/token', [
            'email' => 'admin@stadio.test',
            'password' => 'password',
            'deviceName' => 'Panel móvil',
        ]);

        $adminLogin->assertStatus(202)
            ->assertJsonStructure(['challengeToken', 'expiresAt', 'methods']);

        $verify = $this->postJson('/api/auth/2fa/verify', [
            'challengeToken' => $adminLogin->json('challengeToken'),
            'code' => (new Google2FA)->getCurrentOtp($setup['secret']),
        ]);

        $verify->assertOk()
            ->assertJsonPath('user.id', (string) $admin->id)
            ->assertJsonPath('token', fn ($value) => is_string($value) && $value !== '');
        $this->assertDatabaseHas('personal_access_tokens', [
            'tokenable_id' => $admin->id,
            'name' => 'Panel móvil',
        ]);
    }

    public function test_admin_without_confirmed_two_factor_is_confined_to_setup_and_cannot_get_token(): void
    {
        $admin = User::factory()->admin()->create(['email' => 'nuevo-admin@stadio.test']);

        $login = $this->withHeaders($this->statefulHeaders())->postJson('/api/auth/login', [
            'email' => 'nuevo-admin@stadio.test',
            'password' => 'password',
        ]);

        $login->assertOk()
            ->assertJsonPath('user.role', 'admin')
            ->assertJsonPath('user.twoFactorEnabled', false);
        $this->assertAuthenticatedAs($admin, 'web');

        Sanctum::actingAs($admin);
        $this->getJson('/api/me')->assertOk()->assertJsonPath('twoFactorEnabled', false);
        $this->getJson('/api/me/preferences')
            ->assertForbidden()
            ->assertJsonPath('code', 'TWO_FACTOR_SETUP_REQUIRED');

        $this->postJson('/api/auth/token', [
            'email' => 'nuevo-admin@stadio.test',
            'password' => 'password',
            'deviceName' => 'Tablet Admin',
        ])->assertForbidden()->assertJsonPath('code', 'TWO_FACTOR_SETUP_REQUIRED');

        $setup = $this->postJson('/api/me/2fa/setup');
        $setup->assertOk();
        $secret = $setup->json('secret');

        $this->postJson('/api/me/2fa/confirm', [
            'code' => (new Google2FA)->getCurrentOtp($secret),
        ])->assertNoContent();

        $this->app['auth']->forgetGuards();
        Sanctum::actingAs($admin->refresh());

        $this->getJson('/api/me/preferences')->assertOk();
        $this->postJson('/api/auth/token', [
            'email' => 'nuevo-admin@stadio.test',
            'password' => 'password',
            'deviceName' => 'Tablet Admin',
        ])->assertStatus(202)->assertJsonStructure(['challengeToken', 'expiresAt']);
    }

    public function test_admin_can_regenerate_recovery_codes(): void
    {
        [$admin, $setup] = $this->adminWithTwoFactor();
        Sanctum::actingAs($admin);

        $response = $this->postJson('/api/me/2fa/recovery-codes');

        $response->assertOk()->assertJsonCount(8, 'recoveryCodes');
        $codes = $response->json('recoveryCodes');
        $this->assertNotContains($setup['recoveryCodes'][0], $codes);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_recovery_codes_regenerated',
        ]);
    }

    public function test_admin_can_setup_confirm_and_disable_policy_controls_disable(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $setup = $this->postJson('/api/me/2fa/setup');

        $setup->assertOk()
            ->assertJsonStructure(['secret', 'otpauthUrl', 'recoveryCodes']);
        $secret = $setup->json('secret');
        $this->assertCount(8, $setup->json('recoveryCodes'));

        $google2fa = new Google2FA;

        $this->postJson('/api/me/2fa/confirm', [
            'code' => '000000',
        ])->assertStatus(422)->assertJsonValidationErrors('code');

        $this->postJson('/api/me/2fa/confirm', [
            'code' => $google2fa->getCurrentOtp($secret),
        ])->assertNoContent();

        $this->assertNotNull($admin->refresh()->two_factor_confirmed_at);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_confirmed',
        ]);

        $this->deleteJson('/api/me/2fa')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');
        $this->assertNotNull($admin->refresh()->two_factor_confirmed_at);
        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_disabled',
        ]);

        config(['security.two_factor.required_for_admin' => false]);

        $this->deleteJson('/api/me/2fa')->assertNoContent();

        $admin->refresh();
        $this->assertNull($admin->two_factor_secret);
        $this->assertNull($admin->two_factor_recovery_codes);
        $this->assertNull($admin->two_factor_confirmed_at);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.two_factor_disabled',
        ]);
    }

    public function test_non_admin_users_cannot_manage_two_factor(): void
    {
        $client = User::factory()->create(['role' => 'client']);
        Sanctum::actingAs($client);

        $this->postJson('/api/me/2fa/setup')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');
        $this->postJson('/api/me/2fa/confirm', ['code' => '123456'])
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');
        $this->deleteJson('/api/me/2fa')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');

        $this->postJson('/api/me/2fa/setup')->assertForbidden();
    }
}
