<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminTwoFactor
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null
            && $user->role === 'admin'
            && (bool) config('security.two_factor.required_for_admin', true)
            && ! $user->hasTwoFactorEnabled()) {
            return response()->json([
                'message' => 'Debes configurar la verificación en dos pasos antes de acceder al panel de administración.',
                'code' => 'TWO_FACTOR_SETUP_REQUIRED',
            ], 403);
        }

        return $next($request);
    }
}
