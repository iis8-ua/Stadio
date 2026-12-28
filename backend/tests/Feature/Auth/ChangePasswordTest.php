<?php

namespace Tests\Feature\Auth;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
{
    use RefreshDatabase;

    private function changePassword(User $user, string $current, string $new, string $confirmation)
    {
        Sanctum::actingAs($user);

        return $this->putJson('/api/me/password', [
            'currentPassword' => $current,
            'newPassword' => $new,
            'newPasswordConfirmation' => $confirmation,
        ]);
    }

    public function test_rejects_incorrect_current_password(): void
    {
        $user = User::factory()->create(['password' => 'Password1']);

        $this->changePassword($user, 'Incorrecta1', 'NuevaClave2', 'NuevaClave2')
            ->assertStatus(422)
            ->assertJsonValidationErrors('currentPassword');

        $user->refresh();
        $this->assertTrue(Hash::check('Password1', $user->password));
        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.password_changed',
        ]);
    }

    public function test_rejects_invalid_new_password_and_confirmation_mismatch(): void
    {
        $user = User::factory()->create(['password' => 'Password1']);

        Sanctum::actingAs($user);

        $invalidCases = [
            ['short1A', 'short1A'],
            ['password2', 'password2'],
            ['PASSWORD2', 'PASSWORD2'],
            ['Password', 'Password'],
            ['NuevaClave2', 'OtraClave2'],
        ];

        foreach ($invalidCases as [$password, $confirmation]) {
            $this->putJson('/api/me/password', [
                'currentPassword' => 'Password1',
                'newPassword' => $password,
                'newPasswordConfirmation' => $confirmation,
            ])->assertStatus(422)->assertJsonValidationErrors('newPassword');
        }

        $user->refresh();
        $this->assertTrue(Hash::check('Password1', $user->password));
        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.password_changed',
        ]);
    }

    public function test_changes_password_and_audits_without_secrets(): void
    {
        $user = User::factory()->create(['password' => 'Password1']);

        $response = $this->changePassword($user, 'Password1', 'NuevaClave2', 'NuevaClave2');

        $response->assertOk()->assertJsonPath('message', 'Contraseña actualizada correctamente.');

        $user->refresh();
        $this->assertTrue(Hash::check('NuevaClave2', $user->password));
        $this->assertFalse(Hash::check('Password1', $user->password));

        $audit = AuditLog::query()
            ->where('user_id', $user->id)
            ->where('action', 'auth.password_changed')
            ->first();
        $this->assertNotNull($audit);
        $encodedDetails = json_encode($audit->details);
        $this->assertStringNotContainsString('Password1', (string) $encodedDetails);
        $this->assertStringNotContainsString('NuevaClave2', (string) $encodedDetails);
    }

    public function test_change_password_requires_authentication(): void
    {
        $this->putJson('/api/me/password', [
            'currentPassword' => 'Password1',
            'newPassword' => 'NuevaClave2',
            'newPasswordConfirmation' => 'NuevaClave2',
        ])->assertUnauthorized();
    }
}
