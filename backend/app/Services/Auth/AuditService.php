<?php

namespace App\Services\Auth;

use App\Models\AuditLog;
use App\Models\User;

class AuditService
{
    public function log(
        string $action,
        ?User $user = null,
        ?string $entityType = null,
        string|int|null $entityId = null,
        array $details = [],
        ?string $ipAddress = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'user_id' => $user?->getKey(),
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId !== null ? (string) $entityId : null,
            'details' => $this->sanitize($details),
            'ip_address' => $ipAddress ?? $this->resolveIpAddress(),
        ]);
    }

    private function resolveIpAddress(): ?string
    {
        if (! app()->bound('request')) {
            return null;
        }

        $ip = request()->ip();

        return is_string($ip) ? $ip : null;
    }

    private function sanitize(array $details): array
    {
        $sanitized = [];

        foreach ($details as $key => $value) {
            if (preg_match('/password|passwd|token|secret|recovery|challenge|authorization|code/i', (string) $key) === 1) {
                $sanitized[$key] = '[REDACTED]';

                continue;
            }

            $sanitized[$key] = is_array($value) ? $this->sanitize($value) : $value;
        }

        return $sanitized;
    }
}
