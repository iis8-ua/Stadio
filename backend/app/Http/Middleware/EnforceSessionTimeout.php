<?php

namespace App\Http\Middleware;

use App\Services\Auth\AuditService;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnforceSessionTimeout
{
    public function __construct(private readonly AuditService $auditService) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user === null || $request->bearerToken() !== null || ! $request->hasSession()) {
            return $next($request);
        }

        $timeoutMinutes = (int) config('security.session_idle_timeout_minutes', 30);

        if ($timeoutMinutes > 0) {
            $session = $request->session();
            $lastActivity = $session->get('auth.last_activity');
            $now = now()->timestamp;

            if ($lastActivity !== null && ($now - (int) $lastActivity) > ($timeoutMinutes * 60)) {
                Auth::guard('web')->logout();
                $session->invalidate();
                $session->regenerateToken();

                $this->auditService->log(
                    'auth.session_expired',
                    $user,
                    'user',
                    $user->getKey(),
                    ['reason' => 'inactivity'],
                    $request->ip(),
                );

                return response()->json([
                    'message' => 'La sesión ha expirado por inactividad.',
                    'code' => 'SESSION_EXPIRED',
                ], 401);
            }

            $session->put('auth.last_activity', $now);
        }

        return $next($request);
    }
}
