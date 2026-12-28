<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PreferencesTest extends TestCase
{
    use RefreshDatabase;

    public function test_get_preferences_returns_defaults_and_stored_values(): void
    {
        $user = User::factory()->create(['preferences' => null]);

        Sanctum::actingAs($user);

        $this->getJson('/api/me/preferences')
            ->assertOk()
            ->assertExactJson([
                'theme' => 'system',
                'language' => 'es',
                'weightUnit' => 'kg',
                'notifications' => [
                    'email' => true,
                    'push' => true,
                    'inApp' => true,
                ],
            ]);

        $user->forceFill([
            'preferences' => [
                'theme' => 'dark',
                'language' => 'en',
                'weightUnit' => 'lb',
                'notifications' => ['email' => false, 'push' => true, 'inApp' => false],
            ],
        ])->save();

        $this->getJson('/api/me/preferences')
            ->assertOk()
            ->assertJsonPath('theme', 'dark')
            ->assertJsonPath('language', 'en')
            ->assertJsonPath('weightUnit', 'lb')
            ->assertJsonPath('notifications.email', false);
    }

    public function test_patch_preferences_merges_changes_and_audits(): void
    {
        $user = User::factory()->create([
            'preferences' => [
                'theme' => 'light',
                'language' => 'es',
                'weightUnit' => 'kg',
                'notifications' => ['email' => true, 'push' => true, 'inApp' => true],
            ],
        ]);

        Sanctum::actingAs($user);

        $this->patchJson('/api/me/preferences', [
            'theme' => 'dark',
            'language' => 'en',
            'weightUnit' => 'lb',
            'notifications' => ['email' => false, 'push' => false],
        ])->assertOk()
            ->assertJsonPath('theme', 'dark')
            ->assertJsonPath('language', 'en')
            ->assertJsonPath('weightUnit', 'lb')
            ->assertJsonPath('notifications.email', false)
            ->assertJsonPath('notifications.push', false)
            ->assertJsonPath('notifications.inApp', true);

        $user->refresh();
        $this->assertSame('dark', $user->preferences['theme']);
        $this->assertFalse($user->preferences['notifications']['email']);
        $this->assertTrue($user->preferences['notifications']['inApp']);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.preferences_updated',
        ]);
    }

    public function test_patch_preferences_validates_values_and_authentication(): void
    {
        $this->getJson('/api/me/preferences')->assertUnauthorized();
        $this->patchJson('/api/me/preferences', ['theme' => 'dark'])->assertUnauthorized();

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->patchJson('/api/me/preferences', [
            'theme' => 'neon',
            'language' => 'fr',
            'weightUnit' => 'stone',
            'notifications' => ['email' => 'si'],
        ])->assertStatus(422)->assertJsonValidationErrors([
            'theme',
            'language',
            'weightUnit',
            'notifications.email',
        ]);
    }
}
