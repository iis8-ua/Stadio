<?php

namespace App\Http\Middleware;

use App\Services\Auth\AuditService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveAccount
{
    public function __construct(private readonly AuditService $auditService) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user !== null && $user->status !== 'active') {
            if ($request->hasSession()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            $this->auditService->log(
                'auth.account_inactive',
                $user,
                'user',
                $user->getKey(),
                ['reason' => 'account_inactive'],
                $request->ip(),
            );

            return response()->json([
                'message' => 'La cuenta no está activa.',
                'code' => 'ACCOUNT_INACTIVE',
            ], 401);
        }

        return $next($request);
    }
}
