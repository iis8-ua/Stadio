<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Resources\AuthSessionResource;
use App\Services\Auth\AuditService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ActiveProfileController extends Controller
{
    public function update(Request $request, AuditService $auditService): JsonResponse
    {
        $user = $request->user();

        //solo pueden cambiar el perfil aquellos que son entrenadores
        if ($user->role !== 'trainer') {
            throw new AuthorizationException;
        }

        $validated = $request->validate([
            'profile' => [
                'required',
                'string',
                Rule::in(['personal', 'class_instructor', 'fitness_instructor', 'sports_monitor']),
            ],
        ]);

        $profile = $validated['profile'];

        if (! $user->hasProfile($profile)) {
            throw ValidationException::withMessages([
                'profile' => ['El perfil seleccionado no está asignado a tu cuenta.'],
            ]);
        }

        $previous = $user->active_profile;

        $user->forceFill(['active_profile' => $profile])->save();

        $auditService->log(
            'auth.active_profile_changed',
            $user,
            'user',
            $user->getKey(),
            ['from' => $previous, 'to' => $profile],
            $request->ip(),
        );

        $user->load('profiles');

        return response()->json((new AuthSessionResource($user))->resolve($request));
    }
}
