<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Services\Auth\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function updatePassword(
        ChangePasswordRequest $request,
        AuditService $auditService,
    ): JsonResponse {
        $user = $request->user();

        if (! Hash::check((string) $request->input('currentPassword'), $user->password)) {
            throw ValidationException::withMessages([
                'currentPassword' => ['La contraseña actual no es correcta.'],
            ]);
        }

        $user->forceFill([
            'password' => Hash::make((string) $request->input('newPassword')),
        ])->save();

        $auditService->log(
            'auth.password_changed',
            $user,
            'user',
            $user->getKey(),
            ['changed_at' => now()->toIso8601String()],
            $request->ip(),
        );

        return response()->json([
            'message' => 'Contraseña actualizada correctamente.',
            'code' => 'PASSWORD_UPDATED',
        ]);
    }
}
