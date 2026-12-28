<?php

namespace Tests\Unit\Auth;

use App\Http\Middleware\EnforceSessionTimeout;
use App\Http\Middleware\EnsureActiveAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class SessionTimeoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['web', EnsureActiveAccount::class, EnforceSessionTimeout::class])
            ->get('/_test/session', fn () => response()->json(['ok' => true]));
    }

    public function test_expires_session_after_configured_inactivity_and_refreshes_activity(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'web');
        $activeResponse = $this->withSession([
            'auth.last_activity' => now()->subMinutes(10)->timestamp,
        ])->get('/_test/session');

        $activeResponse->assertOk()->assertJson(['ok' => true]);
        $this->assertEqualsWithDelta(now()->timestamp, (int) session('auth.last_activity'), 5);

        $expiredResponse = $this->withSession([
            'auth.last_activity' => now()->subMinutes(31)->timestamp,
        ])->get('/_test/session');

        $expiredResponse->assertStatus(401)->assertJson([
            'message' => 'La sesión ha expirado por inactividad.',
            'code' => 'SESSION_EXPIRED',
        ]);
        $this->assertGuest('web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.session_expired',
        ]);
    }

    public function test_protected_route_expires_after_inactivity_and_refreshes_with_activity(): void
    {
        $user = User::factory()->create();
        $headers = [
            'Origin' => 'http://localhost:5173',
            'Referer' => 'http://localhost:5173/client/dashboard',
            'Accept' => 'application/json',
        ];

        $this->actingAs($user, 'web');

        $activeResponse = $this->withHeaders($headers)
            ->withSession(['auth.last_activity' => now()->subMinutes(10)->timestamp])
            ->getJson('/api/me');

        $activeResponse->assertOk()->assertJsonPath('id', (string) $user->id);
        $this->assertEqualsWithDelta(now()->timestamp, (int) session('auth.last_activity'), 5);

        $expiredResponse = $this->withHeaders($headers)
            ->withSession(['auth.last_activity' => now()->subMinutes(31)->timestamp])
            ->getJson('/api/me');

        $expiredResponse->assertStatus(401)->assertJson([
            'message' => 'La sesión ha expirado por inactividad.',
            'code' => 'SESSION_EXPIRED',
        ]);
        $this->assertGuest('web');
    }

    public function test_blocks_pending_and_disabled_accounts(): void
    {
        $pending = User::factory()->pendingActivation()->create();

        $pendingResponse = $this->actingAs($pending, 'web')->get('/_test/session');

        $pendingResponse->assertStatus(401)->assertJson([
            'message' => 'La cuenta no está activa.',
            'code' => 'ACCOUNT_INACTIVE',
        ]);
        $this->assertGuest('web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $pending->id,
            'action' => 'auth.account_inactive',
        ]);

        $disabled = User::factory()->disabled()->create();

        $disabledResponse = $this->actingAs($disabled, 'web')->get('/_test/session');

        $disabledResponse->assertStatus(401)->assertJson([
            'message' => 'La cuenta no está activa.',
            'code' => 'ACCOUNT_INACTIVE',
        ]);
        $this->assertGuest('web');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $disabled->id,
            'action' => 'auth.account_inactive',
        ]);
    }
}
