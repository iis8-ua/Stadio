<?php

use App\Http\Middleware\EnforceSessionTimeout;
use App\Http\Middleware\EnsureActiveAccount;
use App\Http\Middleware\EnsureAdminTwoFactor;
use App\Http\Middleware\EnsurePermission;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        $middleware->alias([
            'active.account' => EnsureActiveAccount::class,
            'admin.2fa' => EnsureAdminTwoFactor::class,
            'permission' => EnsurePermission::class,
            'session.timeout' => EnforceSessionTimeout::class,
        ]);
        $middleware->appendToGroup('api', [
            EnsureActiveAccount::class,
            EnforceSessionTimeout::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $wantsJson = fn (Request $request): bool => $request->is('api/*') || $request->expectsJson();

        $exceptions->shouldRenderJsonWhen($wantsJson);

        $exceptions->render(function (ValidationException $e, Request $request) use ($wantsJson) {
            if (! $wantsJson($request)) {
                return null;
            }

            return response()->json([
                'message' => 'Los datos proporcionados no son válidos.',
                'code' => 'VALIDATION_ERROR',
                'errors' => $e->errors(),
            ], 422);
        });

        $exceptions->render(function (AuthenticationException $e, Request $request) use ($wantsJson) {
            if (! $wantsJson($request)) {
                return null;
            }

            return response()->json([
                'message' => 'No autenticado.',
                'code' => 'UNAUTHENTICATED',
            ], 401);
        });

        $exceptions->render(function (AuthorizationException $e, Request $request) use ($wantsJson) {
            if (! $wantsJson($request)) {
                return null;
            }

            return response()->json([
                'message' => 'No tienes permiso para realizar esta acción.',
                'code' => 'FORBIDDEN',
            ], 403);
        });

        $exceptions->render(function (ModelNotFoundException $e, Request $request) use ($wantsJson) {
            if (! $wantsJson($request)) {
                return null;
            }

            return response()->json([
                'message' => 'Recurso no encontrado.',
                'code' => 'NOT_FOUND',
            ], 404);
        });

        $exceptions->render(function (HttpExceptionInterface $e, Request $request) use ($wantsJson) {
            if (! $wantsJson($request)) {
                return null;
            }

            $status = $e->getStatusCode();
            $defaults = [
                401 => ['No autenticado.', 'UNAUTHENTICATED'],
                403 => ['No tienes permiso para realizar esta acción.', 'FORBIDDEN'],
                404 => ['Recurso no encontrado.', 'NOT_FOUND'],
                409 => ['Conflicto con el estado actual del recurso.', 'CONFLICT'],
                422 => ['Los datos proporcionados no son válidos.', 'VALIDATION_ERROR'],
                429 => ['Demasiados intentos. Inténtalo de nuevo más tarde.', 'TOO_MANY_REQUESTS'],
            ];
            [$defaultMessage, $defaultCode] = $defaults[$status] ?? ['Error en la petición.', 'HTTP_ERROR'];

            return response()->json([
                'message' => $e->getMessage() !== '' ? $e->getMessage() : $defaultMessage,
                'code' => $defaultCode,
            ], $status, $e->getHeaders());
        });

        $exceptions->render(function (Throwable $e, Request $request) use ($wantsJson) {
            if (! $wantsJson($request)) {
                return null;
            }

            return response()->json([
                'message' => 'Error interno del servidor.',
                'code' => 'INTERNAL_SERVER_ERROR',
            ], 500);
        });
    })->create();
