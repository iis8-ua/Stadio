<?php

namespace Tests\Feature\Auth;

use App\Models\AuditLog;
use App\Models\User;
use App\Models\UserProfile;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ActiveProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
    }

    public function test_trainer_can_switch_to_assigned_profile_and_audit_change(): void
    {
        $trainer = User::factory()->create([
            'role' => 'trainer',
            'active_profile' => 'personal',
        ]);
        UserProfile::factory()->for($trainer)->create(['profile' => 'personal']);
        UserProfile::factory()->for($trainer)->create(['profile' => 'class_instructor']);

        Sanctum::actingAs($trainer);

        $response = $this->patchJson('/api/me/active-profile', [
            'profile' => 'class_instructor',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.activeProfile', 'class_instructor')
            ->assertJsonPath('activeProfile', 'class_instructor');

        $this->assertContains('clases.crear', $response->json('user.permissions'));
        $this->assertDatabaseHas('users', [
            'id' => $trainer->id,
            'active_profile' => 'class_instructor',
        ]);

        $audit = AuditLog::query()->where('action', 'auth.active_profile_changed')->first();
        $this->assertNotNull($audit);
        $this->assertSame($trainer->id, $audit->user_id);
        $this->assertSame('personal', $audit->details['from'] ?? null);
        $this->assertSame('class_instructor', $audit->details['to'] ?? null);
    }

    public function test_non_trainer_cannot_switch_active_profile(): void
    {
        $client = User::factory()->create(['role' => 'client']);

        Sanctum::actingAs($client);

        $this->patchJson('/api/me/active-profile', [
            'profile' => 'personal',
        ])->assertForbidden()->assertJsonPath('code', 'FORBIDDEN');

        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'auth.active_profile_changed',
        ]);
    }

    public function test_trainer_cannot_switch_to_unassigned_profile(): void
    {
        $trainer = User::factory()->create([
            'role' => 'trainer',
            'active_profile' => 'personal',
        ]);
        UserProfile::factory()->for($trainer)->create(['profile' => 'personal']);
        UserProfile::factory()->for($trainer)->create(['profile' => 'class_instructor']);

        Sanctum::actingAs($trainer);

        $this->patchJson('/api/me/active-profile', [
            'profile' => 'sports_monitor',
        ])->assertStatus(422)->assertJsonValidationErrors('profile');

        $this->assertDatabaseHas('users', [
            'id' => $trainer->id,
            'active_profile' => 'personal',
        ]);
        $this->assertDatabaseMissing('audit_logs', [
            'action' => 'auth.active_profile_changed',
        ]);
    }

    public function test_active_profile_validates_authentication_and_profile_value(): void
    {
        $this->patchJson('/api/me/active-profile', [
            'profile' => 'personal',
        ])->assertUnauthorized();

        $trainer = User::factory()->create([
            'role' => 'trainer',
            'active_profile' => 'personal',
        ]);
        UserProfile::factory()->for($trainer)->create(['profile' => 'personal']);

        Sanctum::actingAs($trainer);

        $this->patchJson('/api/me/active-profile', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('profile');

        $this->patchJson('/api/me/active-profile', ['profile' => 'inventado'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('profile');
    }
}
