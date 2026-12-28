<?php

namespace App\Http\Middleware;

use App\Services\Auth\PermissionService;
use Closure;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

//middleware para comprobar que el usuario tiene permisos para acceder a determinados sitios de la app
class EnsurePermission
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        if ($user === null) {
            throw new AuthenticationException;
        }

        $permissionService = app(PermissionService::class);

        foreach ($permissions as $permission) {
            if (! $permissionService->hasPermission($user, $permission)) {
                throw new AuthorizationException;
            }
        }

        return $next($request);
    }
}
