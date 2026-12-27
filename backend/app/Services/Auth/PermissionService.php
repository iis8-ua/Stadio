<?php

namespace App\Services\Auth;

use App\Models\RolePermission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PermissionService
{
    public const CRITICAL_ADMIN_PERMISSIONS = [
        'configuracion.ver',
        'config.editar',
        'roles.gestionar',
    ];

    public function matrix(): array
    {
        return RolePermission::query()
            ->orderBy('id')
            ->get()
            ->map(fn (RolePermission $rolePermission): array => [
                'role' => $rolePermission->role,
                'permissions' => $rolePermission->permissions ?? [],
            ])
            ->all();
    }

    public function effectivePermissions(User $user): array
    {
        return $this->permissionsFor($user->role, $user->active_profile);
    }

    public function permissionsFor(?string $role, ?string $activeProfile = null): array
    {
        if ($role === null || $role === '') {
            return [];
        }

        $matrix = RolePermission::query()->pluck('permissions', 'role');
        $basePermissions = $matrix->get($role);

        if (! is_array($basePermissions)) {
            return [];
        }

        if ($role !== 'trainer' || $activeProfile === null || $activeProfile === 'personal') {
            return array_values(array_unique($basePermissions));
        }

        $profileKey = $activeProfile;
        $profilePermissions = $matrix->get($profileKey);
        $merged = is_array($profilePermissions)
            ? array_merge($basePermissions, $profilePermissions)
            : $basePermissions;

        return array_values(array_unique($merged));
    }

    public function hasPermission(User $user, string $permission): bool
    {
        return in_array($permission, $this->effectivePermissions($user), true);
    }

    public function updateMatrix(array $roles): array
    {
        $normalized = [];

        foreach ($roles as $role) {
            $roleKey = (string) ($role['role'] ?? '');

            if ($roleKey === '') {
                throw ValidationException::withMessages([
                    'roles' => 'Cada rol debe indicar su identificador.',
                ]);
            }

            $permissions = $role['permissions'] ?? [];

            if (! is_array($permissions)) {
                throw ValidationException::withMessages([
                    'roles' => "Los permisos del rol {$roleKey} deben ser una lista.",
                ]);
            }

            $normalized[$roleKey] = array_values(array_unique(array_filter(
                array_map(static fn ($permission): string => (string) $permission, $permissions),
                static fn (string $permission): bool => $permission !== '',
            )));
        }

        if (! isset($normalized['admin'])) {
            throw ValidationException::withMessages([
                'roles' => 'El rol admin es obligatorio.',
            ]);
        }

        $existingAdminPermissions = RolePermission::query()
            ->where('role', 'admin')
            ->value('permissions');

        $existingPermissions = is_array($existingAdminPermissions)
            ? $existingAdminPermissions
            : [];

        $allKnownPermissions = array_values(array_unique(array_merge(
            self::CRITICAL_ADMIN_PERMISSIONS,
            $existingPermissions,
            ...array_values($normalized),
        )));

        $missingAdminPermissions = array_values(array_diff(
            $allKnownPermissions,
            $normalized['admin'],
        ));

        if ($missingAdminPermissions !== []) {
            throw ValidationException::withMessages([
                'roles' => 'El rol admin debe conservar todos los permisos críticos y el conjunto completo de administración: '.implode(', ', $missingAdminPermissions),
            ]);
        }

        DB::transaction(function () use ($normalized): void {
            foreach ($normalized as $role => $permissions) {
                RolePermission::query()->updateOrCreate(
                    ['role' => $role],
                    ['permissions' => $permissions],
                );
            }
        });

        return $this->matrix();
    }
}
