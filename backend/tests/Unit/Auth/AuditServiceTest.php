<?php

namespace Tests\Unit\Auth;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\Auth\AuditService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_records_an_audit_event_with_actor_entity_details_and_ip(): void
    {
        //las factorias que he creado antes son para usarlas aqui en los test ya que es para crear asi un tipo de dato rapido
        $user = User::factory()->create();

        $log = app(AuditService::class)->log(
            'auth.login',
            $user,
            'user',
            $user->id,
            ['role' => $user->role],
            '203.0.113.10',
        );

        $this->assertInstanceOf(AuditLog::class, $log);
        $this->assertDatabaseHas('audit_logs', [
            'id' => $log->id,
            'user_id' => $user->id,
            'action' => 'auth.login',
            'entity_type' => 'user',
            'entity_id' => (string) $user->id,
            'ip_address' => '203.0.113.10',
        ]);
        $this->assertSame(['role' => 'client'], $log->fresh()->details);
    }

    public function test_redacts_sensitive_detail_keys_recursively(): void
    {
        $log = app(AuditService::class)->log(
            'auth.security_event',
            null,
            'user',
            1,
            [
                'password' => 'secreto',
                'safe' => 'visible',
                'nested' => [
                    'token' => 'abc',
                    'recovery_codes' => ['uno'],
                    'challenge_token' => 'desafio',
                    'ok' => true,
                ],
            ],
            '198.51.100.20',
        );

        $this->assertEquals([
            'password' => '[REDACTED]',
            'safe' => 'visible',
            'nested' => [
                'token' => '[REDACTED]',
                'recovery_codes' => '[REDACTED]',
                'challenge_token' => '[REDACTED]',
                'ok' => true,
            ],
        ], $log->fresh()->details);
        $this->assertNull($log->user_id);
    }
}
