<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Models\UserProfile;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthorizationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        Route::middleware(['auth:sanctum', 'active.account', 'session.timeout', 'permission:clientes.ver'])
            ->get('/_test/authz/clients', fn () => response()->json(['ok' => true]));
        Route::middleware(['auth:sanctum', 'active.account', 'session.timeout', 'permission:config.editar'])
            ->get('/_test/authz/config', fn () => response()->json(['ok' => true]));
        Route::middleware(['auth:sanctum', 'active.account', 'session.timeout', 'permission:clases.crear'])
            ->get('/_test/authz/classes', fn () => response()->json(['ok' => true]));
        Route::middleware(['auth:sanctum', 'active.account', 'session.timeout', 'permission:reservas.reservar'])
            ->get('/_test/authz/reserve', fn () => response()->json(['ok' => true]));
        Route::middleware(['auth:sanctum', 'active.account', 'session.timeout', 'permission:dashboard.ver'])
            ->get('/_test/authz/dashboard', fn () => response()->json(['ok' => true]));
    }

    public function test_reception_can_manage_clients_but_is_restricted_from_configuration_and_installations(): void
    {
        $reception = User::factory()->create(['role' => 'reception']);

        Sanctum::actingAs($reception);

        $this->getJson('/_test/authz/clients')->assertOk();
        $this->getJson('/_test/authz/config')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');

        $this->assertTrue(Gate::forUser($reception)->allows('clientes.ver'));
        $this->assertFalse(Gate::forUser($reception)->allows('promociones.ver'));
        $this->assertFalse(Gate::forUser($reception)->allows('instalaciones.ver'));
        $this->assertFalse(Gate::forUser($reception)->allows('configuracion.ver'));
        $this->assertFalse(Gate::forUser($reception)->allows('roles.gestionar'));
    }

    public function test_maintenance_and_client_are_blocked_from_other_modules(): void
    {
        $maintenance = User::factory()->create(['role' => 'maintenance']);

        Sanctum::actingAs($maintenance);

        $this->getJson('/_test/authz/dashboard')->assertOk();
        $this->getJson('/_test/authz/clients')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');
        $this->assertFalse(Gate::forUser($maintenance)->allows('config.editar'));

        $this->app['auth']->forgetGuards();

        $client = User::factory()->create(['role' => 'client']);

        Sanctum::actingAs($client);

        $this->getJson('/_test/authz/reserve')->assertOk();
        $this->getJson('/_test/authz/clients')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');
        $this->getJson('/_test/authz/classes')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');
        $this->getJson('/_test/authz/config')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');
        $this->assertTrue(Gate::forUser($client)->allows('reservas.reservar'));
        $this->assertTrue(Gate::forUser($client)->allows('ia.usar'));
        $this->assertFalse(Gate::forUser($client)->allows('clientes.ver'));
    }

    public function test_trainer_permissions_update_when_active_profile_changes(): void
    {
        $trainer = User::factory()->create([
            'role' => 'trainer',
            'active_profile' => 'personal',
        ]);
        UserProfile::factory()->for($trainer)->create(['profile' => 'personal']);
        UserProfile::factory()->for($trainer)->create(['profile' => 'class_instructor']);

        Sanctum::actingAs($trainer);

        $this->getJson('/_test/authz/classes')->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');

        $response = $this->patchJson('/api/me/active-profile', [
            'profile' => 'class_instructor',
        ])->assertOk();

        $this->assertContains('clases.crear', $response->json('user.permissions'));

        $this->app['auth']->forgetGuards();
        Sanctum::actingAs($trainer->fresh());

        $this->getJson('/_test/authz/classes')->assertOk();
        $this->assertTrue(Gate::forUser($trainer->fresh())->allows('clases.crear'));
    }

    public function test_admin_has_full_permissions_and_inactive_account_is_rejected(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        Sanctum::actingAs($admin);

        $this->getJson('/_test/authz/config')->assertOk();
        $this->getJson('/_test/authz/clients')->assertOk();
        $this->assertTrue(Gate::forUser($admin)->allows('roles.gestionar'));
        $this->assertTrue(Gate::forUser($admin)->allows('promociones.ver'));

        $this->app['auth']->forgetGuards();

        $disabled = User::factory()->disabled()->create(['role' => 'admin']);

        Sanctum::actingAs($disabled);

        $this->getJson('/_test/authz/clients')
            ->assertStatus(401)
            ->assertJsonPath('code', 'ACCOUNT_INACTIVE');
    }

    public function test_permission_middleware_requires_authentication(): void
    {
        $this->getJson('/_test/authz/clients')
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED');
    }
}
