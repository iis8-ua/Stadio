<?php

namespace Tests\Feature\Auth;

use App\Models\AuditLog;
use App\Models\User;
use App\Notifications\VerifyEmailNotification;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        Notification::fake();
    }

    public function test_get_me_returns_profile_fields_without_sensitive_data(): void
    {
        $user = User::factory()->create([
            'name' => 'Cliente',
            'last_name' => 'Prueba',
            'email' => 'cliente@stadio.test',
            'role' => 'client',
            'phone' => '600123123',
            'sex' => 'Mujer',
            'birth_date' => '1990-05-10',
            'address' => 'Calle Mayor 1',
            'city' => 'Madrid',
            'postal_code' => '28001',
            'goal' => 'Fuerza',
            'weight' => 65.5,
            'target_weight' => 62,
            'frequency' => '3 días/semana',
            'skills' => ['Fuerza', 'Movilidad'],
            'certifications' => ['NSCA-CPT'],
            'languages' => 'Español',
            'bio' => 'Biografía de prueba',
        ]);

        Sanctum::actingAs($user);

        $response = $this->getJson('/api/me');

        $response->assertOk()
            ->assertJsonPath('id', (string) $user->id)
            ->assertJsonPath('name', 'Cliente')
            ->assertJsonPath('lastName', 'Prueba')
            ->assertJsonPath('email', 'cliente@stadio.test')
            ->assertJsonPath('phone', '600123123')
            ->assertJsonPath('sex', 'Mujer')
            ->assertJsonPath('birthDate', '1990-05-10')
            ->assertJsonPath('address', 'Calle Mayor 1')
            ->assertJsonPath('city', 'Madrid')
            ->assertJsonPath('postalCode', '28001')
            ->assertJsonPath('goal', 'Fuerza')
            ->assertJsonPath('weight', 65.5)
            ->assertJsonPath('targetWeight', 62)
            ->assertJsonPath('frequency', '3 días/semana')
            ->assertJsonPath('skills', ['Fuerza', 'Movilidad'])
            ->assertJsonPath('certifications', ['NSCA-CPT'])
            ->assertJsonPath('languages', 'Español')
            ->assertJsonPath('bio', 'Biografía de prueba')
            ->assertJsonPath('emailVerified', true)
            ->assertJsonPath('twoFactorEnabled', false);

        $this->assertArrayNotHasKey('password', $response->json());
        $this->assertArrayNotHasKey('remember_token', $response->json());
        $this->assertArrayNotHasKey('two_factor_secret', $response->json());
    }

    public function test_patch_me_updates_all_profile_fields_and_reverifies_changed_email(): void
    {
        $user = User::factory()->create([
            'name' => 'Cliente',
            'email' => 'cliente@stadio.test',
            'role' => 'client',
            'email_verified_at' => now(),
        ]);

        Sanctum::actingAs($user);

        $response = $this->patchJson('/api/me', [
            'name' => 'Cliente Actualizado',
            'lastName' => 'Apellido Nuevo',
            'email' => 'Nuevo.Correo@Stadio.Test',
            'phone' => '611222333',
            'sex' => 'Hombre',
            'birthDate' => '1985-02-20',
            'address' => 'Avenida Central 5',
            'city' => 'Valencia',
            'postalCode' => '46001',
            'goal' => 'Resistencia',
            'weight' => 78.4,
            'targetWeight' => 74.0,
            'frequency' => '4 días/semana',
            'skills' => ['Cardio', 'Fuerza'],
            'certifications' => ['Monitor deportivo'],
            'languages' => 'Español, inglés',
            'bio' => 'Nueva biografía',
        ]);

        $response->assertOk()
            ->assertJsonPath('name', 'Cliente Actualizado')
            ->assertJsonPath('lastName', 'Apellido Nuevo')
            ->assertJsonPath('email', 'nuevo.correo@stadio.test')
            ->assertJsonPath('phone', '611222333')
            ->assertJsonPath('sex', 'Hombre')
            ->assertJsonPath('birthDate', '1985-02-20')
            ->assertJsonPath('address', 'Avenida Central 5')
            ->assertJsonPath('city', 'Valencia')
            ->assertJsonPath('postalCode', '46001')
            ->assertJsonPath('goal', 'Resistencia')
            ->assertJsonPath('weight', 78.4)
            ->assertJsonPath('targetWeight', 74)
            ->assertJsonPath('frequency', '4 días/semana')
            ->assertJsonPath('skills', ['Cardio', 'Fuerza'])
            ->assertJsonPath('certifications', ['Monitor deportivo'])
            ->assertJsonPath('languages', 'Español, inglés')
            ->assertJsonPath('bio', 'Nueva biografía')
            ->assertJsonPath('emailVerified', false);

        $user->refresh();
        $this->assertSame('nuevo.correo@stadio.test', $user->email);
        $this->assertNull($user->email_verified_at);
        $this->assertSame('611222333', $user->phone);
        $this->assertSame(['Cardio', 'Fuerza'], $user->skills);

        Notification::assertSentTo($user, VerifyEmailNotification::class);
        $this->assertDatabaseHas('account_action_tokens', [
            'user_id' => $user->id,
            'type' => 'email_verification',
            'used_at' => null,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.profile_updated',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.email_changed',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.email_verification_sent',
        ]);
    }

    public function test_patch_me_rejects_email_from_another_account_and_invalid_fields(): void
    {
        User::factory()->create(['email' => 'ocupado@stadio.test']);
        $user = User::factory()->create([
            'email' => 'cliente@stadio.test',
            'email_verified_at' => now(),
        ]);

        Sanctum::actingAs($user);

        $this->patchJson('/api/me', ['email' => 'ocupado@stadio.test'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        $this->patchJson('/api/me', [
            'sex' => 'Otro',
            'birthDate' => 'no-es-fecha',
            'weight' => -5,
            'skills' => 'no-es-array',
        ])->assertStatus(422)->assertJsonValidationErrors(['sex', 'birthDate', 'weight', 'skills']);

        $user->refresh();
        $this->assertSame('cliente@stadio.test', $user->email);
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_patch_me_keeps_verification_when_email_does_not_change_and_audits_without_values(): void
    {
        $user = User::factory()->create([
            'email' => 'cliente@stadio.test',
            'email_verified_at' => now(),
            'bio' => 'Anterior',
        ]);

        Sanctum::actingAs($user);

        $this->patchJson('/api/me', [
            'name' => 'Nombre Nuevo',
            'email' => 'CLIENTE@stadio.test',
            'bio' => 'Texto privado',
        ])->assertOk()->assertJsonPath('emailVerified', true);

        Notification::assertNothingSent();
        $this->assertDatabaseMissing('account_action_tokens', [
            'type' => 'email_verification',
        ]);

        $audit = AuditLog::query()
            ->where('user_id', $user->id)
            ->where('action', 'auth.profile_updated')
            ->first();
        $this->assertNotNull($audit);
        $this->assertStringNotContainsString('Texto privado', json_encode($audit->details));
        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.email_changed',
        ]);
    }

    public function test_profile_endpoints_require_authentication(): void
    {
        $this->getJson('/api/me')->assertUnauthorized();
        $this->patchJson('/api/me', ['name' => 'Sin sesión'])->assertUnauthorized();
    }
}
