<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\UpdateRolePermissionsRequest;
use App\Services\Auth\AuditService;
use App\Services\Auth\PermissionService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RolePermissionController extends Controller
{
    public function index(Request $request, PermissionService $permissionService): JsonResponse
    {
        $actor = $request->user();

        if ($actor === null || $actor->role !== 'admin') {
            throw new AuthorizationException;
        }

        return response()->json($permissionService->matrix());
    }

    public function update(
        UpdateRolePermissionsRequest $request,
        PermissionService $permissionService,
        AuditService $auditService,
    ): JsonResponse {
        $actor = $request->user();

        if ($actor === null || $actor->role !== 'admin') {
            throw new AuthorizationException;
        }

        $roles = $request->validated()['roles'];
        $matrix = $permissionService->updateMatrix($roles);

        $auditService->log(
            'auth.role_permissions_updated',
            $actor,
            'role_permissions',
            null,
            ['roles' => array_map(
                static fn (array $role): string => (string) $role['role'],
                $roles,
            )],
            $request->ip(),
        );

        return response()->json($matrix);
    }
}
