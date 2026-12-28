<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AvatarTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    private function imageContents(string $extension): string
    {
        return match ($extension) {
            'png' => base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zs9sAAAAASUVORK5CYII='),
            'webp' => base64_decode('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA'),
            default => base64_decode('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EH//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EH//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EH//2Q=='),
        };
    }

    private function imageFile(string $name): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            $name,
            $this->imageContents(pathinfo($name, PATHINFO_EXTENSION)),
        );
    }

    public function test_user_can_upload_jpg_png_and_webp_avatar_and_replace_previous_file(): void
    {
        $user = User::factory()->create();
        Storage::disk('public')->put('avatars/anterior.jpg', 'old');
        $user->forceFill(['avatar_path' => 'avatars/anterior.jpg'])->save();

        Sanctum::actingAs($user);

        foreach (['avatar.jpg', 'avatar.png', 'avatar.webp'] as $name) {
            $response = $this->postJson('/api/me/avatar', [
                'file' => $this->imageFile($name),
            ]);

            $response->assertOk()->assertJsonStructure(['avatarUrl']);

            $user->refresh();
            $this->assertNotNull($user->avatar_path);
            $this->assertStringStartsWith('avatars/', $user->avatar_path);
            Storage::disk('public')->assertExists($user->avatar_path);
            $this->assertStringContainsString('storage/avatars/', $response->json('avatarUrl'));
        }

        Storage::disk('public')->assertMissing('avatars/anterior.jpg');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.avatar_updated',
        ]);
    }

    public function test_user_can_delete_avatar(): void
    {
        $user = User::factory()->create();
        Storage::disk('public')->put('avatars/actual.png', 'image');
        $user->forceFill(['avatar_path' => 'avatars/actual.png'])->save();

        Sanctum::actingAs($user);

        $this->deleteJson('/api/me/avatar')->assertNoContent();

        $user->refresh();
        $this->assertNull($user->avatar_path);
        Storage::disk('public')->assertMissing('avatars/actual.png');
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.avatar_deleted',
        ]);
        $this->getJson('/api/me')->assertOk()->assertJsonPath('avatarUrl', null);
    }

    public function test_avatar_upload_rejects_invalid_format_and_size(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/me/avatar', [
            'file' => UploadedFile::fake()->createWithContent('avatar.txt', 'no es imagen'),
        ])->assertStatus(422)->assertJsonValidationErrors('file');

        $oversized = UploadedFile::fake()->createWithContent(
            'grande.jpg',
            $this->imageContents('jpg').str_repeat("\0", 2 * 1024 * 1024),
        );

        $this->postJson('/api/me/avatar', [
            'file' => $oversized,
        ])->assertStatus(422)->assertJsonValidationErrors('file');

        $user->refresh();
        $this->assertNull($user->avatar_path);
        $this->assertDatabaseMissing('audit_logs', [
            'user_id' => $user->id,
            'action' => 'auth.avatar_updated',
        ]);
    }

    public function test_avatar_endpoints_require_authentication(): void
    {
        $this->postJson('/api/me/avatar', [])->assertUnauthorized();
        $this->deleteJson('/api/me/avatar')->assertUnauthorized();
    }
}
