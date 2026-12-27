<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Models\UserProfile;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(ValidateCsrfToken::class);
        config(['security.rate_limits.login_per_minute' => 5]);
    }

    private function login(string $email, string $password)
    {
        return $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/login',
        ])->postJson('/api/auth/login', [
            'email' => $email,
            'password' => $password,
        ]);
    }

    public function test_active_client_can_login_and_receives_user_session(): void
    {
        $client = User::factory()->create([
            'name' => 'Cliente Prueba',
            'email' => 'cliente@stadio.test',
            'role' => 'client',
        ]);

        $response = $this->login('cliente@stadio.test', 'password');

        $response->assertOk()
            ->assertJsonPath('user.id', (string) $client->id)
            ->assertJsonPath('user.email', 'cliente@stadio.test')
            ->assertJsonPath('user.name', 'Cliente Prueba')
            ->assertJsonPath('user.role', 'client');
        $this->assertNull($response->json('token'));
        $this->assertAuthenticatedAs($client, 'web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $client->id,
            'action' => 'auth.login',
        ]);
    }

    public function test_staff_login_returns_assigned_profiles_and_active_profile(): void
    {
        $trainer = User::factory()->create([
            'email' => 'entrenador@stadio.test',
            'role' => 'trainer',
            'active_profile' => 'class_instructor',
        ]);
        UserProfile::factory()->for($trainer)->create(['profile' => 'personal']);
        UserProfile::factory()->for($trainer)->create(['profile' => 'class_instructor']);

        $response = $this->login('entrenador@stadio.test', 'password');

        $response->assertOk()
            ->assertJsonPath('user.role', 'trainer')
            ->assertJsonPath('user.activeProfile', 'class_instructor');
        $this->assertContains('personal', $response->json('user.trainerProfiles'));
        $this->assertContains('class_instructor', $response->json('user.trainerProfiles'));
        $this->assertAuthenticatedAs($trainer, 'web');
    }

    public function test_reception_and_maintenance_users_can_login(): void
    {
        $reception = User::factory()->create([
            'email' => 'recepcion@stadio.test',
            'role' => 'reception',
        ]);
        $maintenance = User::factory()->create([
            'email' => 'mantenimiento@stadio.test',
            'role' => 'maintenance',
        ]);

        $this->login('recepcion@stadio.test', 'password')->assertOk()->assertJsonPath('user.role', 'reception');
        $this->assertAuthenticatedAs($reception, 'web');

        $this->app['auth']->forgetGuards();

        $this->login('mantenimiento@stadio.test', 'password')->assertOk()->assertJsonPath('user.role', 'maintenance');
        $this->assertAuthenticatedAs($maintenance, 'web');
    }

    public function test_invalid_credentials_and_unknown_email_return_the_same_generic_error(): void
    {
        User::factory()->create(['email' => 'cliente@stadio.test']);

        $wrongPassword = $this->login('cliente@stadio.test', 'incorrecta');
        $unknownEmail = $this->login('noexiste@stadio.test', 'password');

        $wrongPassword->assertStatus(422)->assertJsonStructure(['message']);
        $unknownEmail->assertStatus(422)->assertJsonStructure(['message']);
        $this->assertSame($wrongPassword->json('message'), $unknownEmail->json('message'));
        $this->assertGuest('web');
    }

    public function test_pending_and_disabled_accounts_cannot_login(): void
    {
        $pending = User::factory()->pendingActivation()->create([
            'email' => 'pendiente@stadio.test',
        ]);
        $disabled = User::factory()->disabled()->create([
            'email' => 'desactivado@stadio.test',
        ]);

        $pendingResponse = $this->login('pendiente@stadio.test', 'password');
        $disabledResponse = $this->login('desactivado@stadio.test', 'password');

        $pendingResponse->assertStatus(422)->assertJsonStructure(['message']);
        $disabledResponse->assertStatus(422)->assertJsonStructure(['message']);
        $this->assertSame($pendingResponse->json('message'), $disabledResponse->json('message'));
        $this->assertGuest('web');
    }

    public function test_login_validates_email_and_password(): void
    {
        $this->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/auth/login', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);

        $this->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/auth/login', [
                'email' => 'no-es-un-email',
                'password' => '',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_is_rate_limited_after_configured_attempts(): void
    {
        User::factory()->create(['email' => 'cliente@stadio.test']);

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->login('cliente@stadio.test', 'incorrecta')->assertStatus(422);
        }

        $response = $this->login('cliente@stadio.test', 'incorrecta');

        $response->assertStatus(429)->assertJsonStructure(['message']);
    }
}
