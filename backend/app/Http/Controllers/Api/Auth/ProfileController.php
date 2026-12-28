<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Http\Requests\Auth\ProfileUpdateRequest;
use App\Http\Resources\UserResource;
use App\Services\Auth\AuditService;
use App\Services\Auth\EmailVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(
            (new UserResource($request->user()->load('profiles')))->resolve($request),
        );
    }

    public function update(
        ProfileUpdateRequest $request,
        AuditService $auditService,
        EmailVerificationService $emailVerificationService,
    ): JsonResponse {
        $user = $request->user();
        $data = $request->validated();

        $emailChanged = array_key_exists('email', $data)
            && strtolower((string) $data['email']) !== strtolower((string) $user->email);

        $mapping = [
            'name' => 'name',
            'lastName' => 'last_name',
            'phone' => 'phone',
            'sex' => 'sex',
            'birthDate' => 'birth_date',
            'address' => 'address',
            'city' => 'city',
            'postalCode' => 'postal_code',
            'goal' => 'goal',
            'weight' => 'weight',
            'targetWeight' => 'target_weight',
            'frequency' => 'frequency',
            'skills' => 'skills',
            'certifications' => 'certifications',
            'languages' => 'languages',
            'bio' => 'bio',
        ];

        $attributes = [];

        foreach ($mapping as $inputKey => $column) {
            if (array_key_exists($inputKey, $data)) {
                $attributes[$column] = $data[$inputKey];
            }
        }

        if ($emailChanged) {
            $attributes['email'] = $data['email'];
            $attributes['email_verified_at'] = null;
        }

        if ($attributes !== []) {
            $user->forceFill($attributes)->save();
        }

        $auditService->log(
            'auth.profile_updated',
            $user,
            'user',
            $user->getKey(),
            ['fields' => array_keys($data)],
            $request->ip(),
        );

        if ($emailChanged) {
            $auditService->log(
                'auth.email_changed',
                $user,
                'user',
                $user->getKey(),
                [],
                $request->ip(),
            );

            $emailVerificationService->sendVerification($user);
        }

        $user->load('profiles');

        return response()->json((new UserResource($user))->resolve($request));
    }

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
