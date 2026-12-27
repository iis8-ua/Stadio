<?php

namespace Tests\Unit\Auth;

use App\Models\RolePermission;
use App\Models\User;
use App\Models\UserProfile;
use App\Services\Auth\PermissionService;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class PermissionServiceTest extends TestCase
{
    use RefreshDatabase;

    private PermissionService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        $this->service = app(PermissionService::class);
    }

    public function test_resolves_effective_permissions_by_role_and_profile(): void
    {
        $client = User::factory()->create(['role' => 'client']);
        $this->assertSame(['reservas.reservar', 'ia.usar'], $this->service->effectivePermissions($client));
        $this->assertTrue($this->service->hasPermission($client, 'reservas.reservar'));
        $this->assertFalse($this->service->hasPermission($client, 'clientes.ver'));

        $admin = User::factory()->create(['role' => 'admin']);
        $this->assertCount(44, $this->service->effectivePermissions($admin));
        $this->assertTrue($this->service->hasPermission($admin, 'roles.gestionar'));

        $trainer = User::factory()->create(['role' => 'trainer', 'active_profile' => 'personal']);
        UserProfile::factory()->for($trainer)->create(['profile' => 'personal']);
        $this->assertContains('clientes.gestionar', $this->service->effectivePermissions($trainer));
        $this->assertNotContains('roles.gestionar', $this->service->effectivePermissions($trainer));

        $instructor = User::factory()->create(['role' => 'trainer', 'active_profile' => 'class_instructor']);
        UserProfile::factory()->for($instructor)->create(['profile' => 'class_instructor']);
        $instructorPermissions = $this->service->effectivePermissions($instructor);
        $this->assertContains('clases.crear', $instructorPermissions);
        $this->assertContains('clientes.gestionar', $instructorPermissions);
        $this->assertNotContains('roles.gestionar', $instructorPermissions);

        $this->assertSame([], $this->service->permissionsFor('unknown-role'));
    }

    public function test_updates_matrix_and_protects_admin_permissions(): void
    {
        $matrix = $this->service->matrix();
        $this->assertCount(8, $matrix);

        $updated = $matrix;
        foreach ($updated as &$role) {
            if ($role['role'] === 'reception') {
                $role['permissions'][] = 'notificaciones.gestionar';
            }
        }
        unset($role);

        $result = $this->service->updateMatrix($updated);
        $reception = collect($result)->firstWhere('role', 'reception');
        $this->assertContains('notificaciones.gestionar', $reception['permissions']);
        $this->assertDatabaseHas('role_permissions', ['role' => 'reception']);
    }

    public function test_rejects_removing_critical_or_existing_admin_permissions(): void
    {
        $matrix = $this->service->matrix();
        $before = RolePermission::query()->where('role', 'admin')->first()->permissions;

        $invalid = $matrix;
        foreach ($invalid as &$role) {
            if ($role['role'] === 'admin') {
                $role['permissions'] = array_values(array_diff($role['permissions'], ['roles.gestionar']));
            }
        }
        unset($role);

        try {
            $this->service->updateMatrix($invalid);
            $this->fail('Debía lanzar ValidationException');
        } catch (ValidationException $exception) {
            $this->assertArrayHasKey('roles', $exception->errors());
        }

        $this->assertSame($before, RolePermission::query()->where('role', 'admin')->first()->permissions);
    }
}
