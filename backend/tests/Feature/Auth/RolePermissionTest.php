<?php

namespace Tests\Feature\Auth;

use App\Models\RolePermission;
use App\Models\User;
use App\Services\Auth\PermissionService;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Gate;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RolePermissionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['security.two_factor.required_for_admin' => false]);
        $this->seed(RolePermissionSeeder::class);
    }

    private function validMatrix(): array
    {
        return RolePermission::query()
            ->orderBy('id')
            ->get()
            ->map(fn (RolePermission $role): array => [
                'role' => $role->role,
                'permissions' => $role->permissions,
            ])
            ->all();
    }

    public function test_admin_can_consult_matrix_and_other_roles_are_rejected(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $response = $this->getJson('/api/settings/roles');

        $response->assertOk()->assertJsonCount(8);
        $roles = collect($response->json())->keyBy('role');
        $this->assertCount(44, $roles['admin']['permissions']);
        $this->assertSame(['reservas.reservar', 'ia.usar'], $roles['client']['permissions']);

        $this->app['auth']->forgetGuards();

        $reception = User::factory()->create(['role' => 'reception']);
        Sanctum::actingAs($reception);

        $this->getJson('/api/settings/roles')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');
        $this->putJson('/api/settings/roles', ['roles' => $this->validMatrix()])
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');

        $this->app['auth']->forgetGuards();
        $trainer = User::factory()->create(['role' => 'trainer', 'active_profile' => 'personal']);
        Sanctum::actingAs($trainer);

        $this->getJson('/api/settings/roles')->assertForbidden();
        $this->putJson('/api/settings/roles', ['roles' => $this->validMatrix()])
            ->assertForbidden();
    }

    public function test_settings_roles_require_authentication(): void
    {
        $this->getJson('/api/settings/roles')->assertUnauthorized();
        $this->putJson('/api/settings/roles', ['roles' => []])->assertUnauthorized();
    }

    public function test_admin_can_update_matrix_and_effective_permissions_change_with_audit(): void
    {
        $admin = User::factory()->admin()->create();
        $reception = User::factory()->create(['role' => 'reception']);
        Sanctum::actingAs($admin);

        $matrix = $this->validMatrix();
        foreach ($matrix as &$role) {
            if ($role['role'] === 'reception') {
                $role['permissions'][] = 'promociones.ver';
            }
        }
        unset($role);

        $response = $this->putJson('/api/settings/roles', ['roles' => $matrix]);

        $response->assertOk()->assertJsonCount(8);
        $receptionPermissions = collect($response->json())->firstWhere('role', 'reception')['permissions'];
        $this->assertContains('promociones.ver', $receptionPermissions);

        $this->assertDatabaseHas('role_permissions', [
            'role' => 'reception',
        ]);
        $permissionService = app(PermissionService::class);
        $this->assertTrue($permissionService->hasPermission($reception->refresh(), 'promociones.ver'));
        $this->assertTrue(Gate::forUser($reception)->allows('promociones.ver'));

        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.role_permissions_updated',
            'entity_type' => 'role_permissions',
        ]);
    }

    public function test_matrix_update_rejects_removing_critical_admin_permissions_without_persisting(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);
        $before = RolePermission::query()->where('role', 'admin')->value('permissions');

        $matrix = $this->validMatrix();
        foreach ($matrix as &$role) {
            if ($role['role'] === 'admin') {
                $role['permissions'] = array_values(array_diff($role['permissions'], ['roles.gestionar']));
            }
            if ($role['role'] === 'client') {
                $role['permissions'][] = 'ia.usar';
            }
        }
        unset($role);

        $this->putJson('/api/settings/roles', ['roles' => $matrix])
            ->assertStatus(422)
            ->assertJsonValidationErrors('roles');

        $stored = RolePermission::query()->where('role', 'admin')->value('permissions');
        $this->assertSame(
            is_string($before) ? json_decode($before, true) : $before,
            is_string($stored) ? json_decode($stored, true) : $stored,
        );
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'auth.role_permissions_updated',
        ]);
    }

    public function test_matrix_update_validates_payload_structure_roles_and_permissions(): void
    {
        $admin = User::factory()->admin()->create();
        Sanctum::actingAs($admin);

        $this->putJson('/api/settings/roles', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('roles');

        $this->putJson('/api/settings/roles', [
            'roles' => [['role' => 'inventado', 'permissions' => []]],
        ])->assertStatus(422)->assertJsonValidationErrors('roles.0.role');

        $invalidPermission = $this->validMatrix();
        foreach ($invalidPermission as &$role) {
            if ($role['role'] === 'client') {
                $role['permissions'][] = 'permiso.inexistente';
            }
        }
        unset($role);

        $this->putJson('/api/settings/roles', ['roles' => $invalidPermission])
            ->assertStatus(422)
            ->assertJsonValidationErrors('roles.7.permissions.2');

        $matrixWithoutAdmin = array_values(array_filter(
            $this->validMatrix(),
            fn (array $role): bool => $role['role'] !== 'admin',
        ));

        $this->putJson('/api/settings/roles', ['roles' => $matrixWithoutAdmin])
            ->assertStatus(422)
            ->assertJsonValidationErrors('roles');
    }
}
