<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Http\Middleware\ValidateCsrfToken;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LogoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware(ValidateCsrfToken::class);
    }

    private function statefulHeaders(): array
    {
        return [
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/client/dashboard',
            'Accept' => 'application/json',
        ];
    }

    public function test_web_session_logout_invalidates_session_and_audits(): void
    {
        $user = User::factory()->create([
            'email' => 'cliente@stadio.test',
        ]);

        $this->actingAs($user, 'web')->withSession([
            'auth.last_activity' => now()->timestamp,
        ]);

        $response = $this->withHeaders($this->statefulHeaders())->postJson('/api/auth/logout');

        $response->assertNoContent();
        $this->assertGuest('web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.logout',
        ]);

        $this->app['auth']->forgetGuards();

        $this->withHeaders($this->statefulHeaders())
            ->getJson('/api/me')
            ->assertUnauthorized();
    }

    public function test_bearer_token_logout_revokes_only_current_token(): void
    {
        $user = User::factory()->create([
            'email' => 'movil@stadio.test',
        ]);
        $current = $user->createToken('movil-actual', ['api:access']);
        $other = $user->createToken('movil-otro', ['api:access']);

        $response = $this->withHeaders([
            'Authorization' => 'Bearer '.$current->plainTextToken,
            'Accept' => 'application/json',
        ])->postJson('/api/auth/logout');

        $response->assertNoContent();
        $this->assertDatabaseMissing('personal_access_tokens', [
            'id' => $current->accessToken->id,
        ]);
        $this->assertDatabaseHas('personal_access_tokens', [
            'id' => $other->accessToken->id,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.logout',
        ]);

        $this->app['auth']->forgetGuards();

        $this->withHeaders([
            'Authorization' => 'Bearer '.$current->plainTextToken,
            'Accept' => 'application/json',
        ])->getJson('/api/me')->assertUnauthorized();

        $this->withHeaders([
            'Authorization' => 'Bearer '.$other->plainTextToken,
            'Accept' => 'application/json',
        ])->getJson('/api/me')->assertOk()->assertJsonPath('id', (string) $user->id);
    }

    public function test_logout_requires_authentication(): void
    {
        $this->postJson('/api/auth/logout')
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED');
    }
}
