<?php

namespace Database\Factories;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Factories\Factory;

class AuditLogFactory extends Factory
{
    protected $model = AuditLog::class;

    public function definition(): array
    {
        return [
            'user_id' => null,
            'action' => 'auth.login',
            'entity_type' => null,
            'entity_id' => null,
            'details' => [],
            'ip_address' => '127.0.0.1',
        ];
    }
}
