<?php

namespace Tests\Unit\Auth;

use App\Models\AccountActionToken;
use App\Models\AccountEmail;
use App\Models\RolePermission;
use App\Models\User;
use App\Notifications\AccountAccessNotification;
use App\Services\Auth\AccountService;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;
use Tests\TestCase;

class AccountServiceTest extends TestCase
{
    use RefreshDatabase;

    private AccountService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
        Notification::fake();
        $this->service = app(AccountService::class);
    }

    private function activationTokenFor(User $user): string
    {
        $notification = Notification::sent($user, AccountAccessNotification::class)->last();
        $this->assertInstanceOf(AccountAccessNotification::class, $notification);

        $query = parse_url($notification->activationUrl, PHP_URL_QUERY);
        parse_str((string) $query, $parameters);

        return (string) ($parameters['token'] ?? '');
    }

    public function test_admin_creates_pending_client_account_and_records_access_email_without_secrets(): void
    {
        $admin = User::factory()->admin()->create();

        $user = $this->service->createAccount(
            $admin,
            'Nuevo.Cliente@Example.test',
            'Cliente Nuevo',
        );

        $this->assertSame('nuevo.cliente@example.test', $user->email);
        $this->assertSame('client', $user->role);
        $this->assertSame('pending_activation', $user->status);
        $this->assertNull($user->active_profile);
        $this->assertNull($user->email_verified_at);
        $this->assertStringNotContainsString('password', $user->password);

        $token = $this->activationTokenFor($user);
        $this->assertNotSame('', $token);
        $this->assertStringStartsWith(
            rtrim((string) config('app.frontend_url'), '/').'/activate-account?token=',
            Notification::sent($user, AccountAccessNotification::class)->last()->activationUrl,
        );

        $actionToken = AccountActionToken::query()->where('user_id', $user->id)->first();
        $this->assertNotNull($actionToken);
        $this->assertSame('activation', $actionToken->type);
        $this->assertSame(hash('sha256', $token), $actionToken->token_hash);
        $this->assertNull($actionToken->used_at);
        $this->assertTrue($actionToken->expires_at->isFuture());

        $email = AccountEmail::query()->where('user_id', $user->id)->first();
        $this->assertNotNull($email);
        $this->assertSame('access', $email->type);
        $this->assertSame('nuevo.cliente@example.test', $email->recipient_email);
        $this->assertSame($admin->id, $email->created_by);
        $this->assertNotNull($email->sent_at);
        $this->assertStringNotContainsString($token, $email->body_preview);
        $this->assertStringNotContainsString('password', $email->body_preview);

        Notification::assertSentTo($user, AccountAccessNotification::class);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'account.created',
            'entity_id' => (string) $user->id,
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'account.access_email_sent',
            'entity_id' => (string) $user->id,
        ]);
    }

    public function test_reception_creates_pending_employee_with_profiles_and_active_profile(): void
    {
        $reception = User::factory()->create(['role' => 'reception']);

        $user = $this->service->createAccount(
            $reception,
            'profe@stadio.test',
            'Profe Nueva',
            'trainer',
            ['personal', 'class_instructor', 'personal'],
        );

        $this->assertSame('trainer', $user->role);
        $this->assertSame('pending_activation', $user->status);
        $this->assertSame('personal', $user->active_profile);
        $this->assertEqualsCanonicalizing(
            ['personal', 'class_instructor'],
            $user->profiles->pluck('profile')->all(),
        );
        $this->assertDatabaseHas('user_profiles', [
            'user_id' => $user->id,
            'profile' => 'class_instructor',
        ]);
        Notification::assertSentTo($user, AccountAccessNotification::class);
    }

    public function test_account_creation_requires_admin_or_reception_with_permission(): void
    {
        $trainer = User::factory()->create(['role' => 'trainer', 'active_profile' => 'personal']);
        $maintenance = User::factory()->create(['role' => 'maintenance']);

        foreach ([$trainer, $maintenance] as $actor) {
            try {
                $this->service->createAccount($actor, 'bloqueado@stadio.test', 'Bloqueado');
                $this->fail('Debía rechazar la creación de cuenta.');
            } catch (AuthorizationException) {
                $this->assertTrue(true);
            }
        }

        RolePermission::query()->where('role', 'reception')->update(['permissions' => []]);
        $reception = User::factory()->create(['role' => 'reception']);

        $this->expectException(AuthorizationException::class);

        try {
            $this->service->createAccount($reception, 'otro@stadio.test', 'Otro');
        } finally {
            $this->assertDatabaseMissing('users', ['email' => 'otro@stadio.test']);
            $this->assertDatabaseMissing('users', ['email' => 'bloqueado@stadio.test']);
        }
    }

    public function test_rejects_duplicate_email_and_invalid_role_profile_combinations(): void
    {
        $admin = User::factory()->admin()->create();
        $this->service->createAccount($admin, 'cliente@stadio.test', 'Cliente');

        $cases = [
            ['cliente@stadio.test', 'client', []],
            ['cliente2@stadio.test', 'client', ['personal']],
            ['profe@stadio.test', 'trainer', []],
            ['invalido@stadio.test', 'superadmin', []],
        ];

        foreach ($cases as [$email, $role, $profiles]) {
            try {
                $this->service->createAccount($admin, $email, 'Prueba', $role, $profiles);
                $this->fail('Debía lanzar ValidationException para '.$email);
            } catch (ValidationException $exception) {
                $this->assertNotEmpty($exception->errors());
            }
        }

        $this->assertDatabaseCount('users', 2);
        $this->assertDatabaseCount('account_emails', 1);
    }

    public function test_resend_regenerates_token_and_records_new_email_and_audit(): void
    {
        $admin = User::factory()->admin()->create();
        $user = $this->service->createAccount($admin, 'cliente@stadio.test', 'Cliente');
        $firstToken = $this->activationTokenFor($user);
        $firstActionToken = AccountActionToken::query()->where('user_id', $user->id)->first();

        $email = $this->service->resendAccessEmail($user, $admin);

        $this->assertSame('resend_access', $email->type);
        $this->assertSame($admin->id, $email->created_by);
        $this->assertDatabaseCount('account_emails', 2);

        $firstActionToken->refresh();
        $this->assertNotNull($firstActionToken->used_at);

        $newActionToken = AccountActionToken::query()
            ->where('user_id', $user->id)
            ->whereNull('used_at')
            ->first();
        $this->assertNotNull($newActionToken);

        $secondToken = $this->activationTokenFor($user);
        $this->assertNotSame($firstToken, $secondToken);
        $this->assertSame(hash('sha256', $secondToken), $newActionToken->token_hash);

        Notification::assertSentToTimes($user, AccountAccessNotification::class, 2);
        $this->assertStringNotContainsString($secondToken, $email->body_preview);
        $this->assertDatabaseHas('audit_logs', [
            'user_id' => $admin->id,
            'action' => 'account.access_email_resent',
            'entity_id' => (string) $user->id,
        ]);
    }

    public function test_resend_access_email_is_rate_limited(): void
    {
        config(['security.rate_limits.account_access_email_per_minute' => 2]);
        $admin = User::factory()->admin()->create();
        $user = $this->service->createAccount($admin, 'cliente@stadio.test', 'Cliente');

        $this->service->resendAccessEmail($user, $admin);
        $this->service->resendAccessEmail($user, $admin);

        try {
            $this->service->resendAccessEmail($user, $admin);
            $this->fail('Debía limitar el reenvío de correo de acceso.');
        } catch (TooManyRequestsHttpException $exception) {
            $this->assertSame(429, $exception->getStatusCode());
            $this->assertStringContainsString('Demasiados reenvíos', $exception->getMessage());
        }

        $this->assertDatabaseCount('account_emails', 3);
        Notification::assertSentToTimes($user, AccountAccessNotification::class, 3);
    }

    public function test_resend_requires_permission_and_pending_account(): void
    {
        $admin = User::factory()->admin()->create();
        $maintenance = User::factory()->create(['role' => 'maintenance']);
        $user = $this->service->createAccount($admin, 'cliente@stadio.test', 'Cliente');

        try {
            $this->service->resendAccessEmail($user, $maintenance);
            $this->fail('Debía rechazar el reenvío sin permiso.');
        } catch (AuthorizationException) {
            $this->assertDatabaseCount('account_emails', 1);
        }

        $user->forceFill(['status' => 'active'])->save();

        $this->expectException(ValidationException::class);
        $this->service->resendAccessEmail($user, $admin);
    }
}
