<?php

namespace App\Http\Resources;

use App\Services\Auth\PermissionService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'email' => $this->email,
            'name' => $this->name,
            'lastName' => $this->last_name,
            'role' => $this->role,
            'clientId' => $this->client_id !== null ? (string) $this->client_id : null,
            'employeeId' => $this->employee_id !== null ? (string) $this->employee_id : null,
            'trainerProfiles' => $this->profiles->pluck('profile')->values()->all(),
            'activeProfile' => $this->active_profile,
            'permissions' => app(PermissionService::class)->effectivePermissions($this->resource),
            'phone' => $this->phone,
            'sex' => $this->sex,
            'birthDate' => $this->birth_date?->format('Y-m-d'),
            'address' => $this->address,
            'city' => $this->city,
            'postalCode' => $this->postal_code,
            'goal' => $this->goal,
            'weight' => $this->weight !== null ? (float) $this->weight : null,
            'targetWeight' => $this->target_weight !== null ? (float) $this->target_weight : null,
            'frequency' => $this->frequency,
            'skills' => $this->skills,
            'certifications' => $this->certifications,
            'languages' => $this->languages,
            'bio' => $this->bio,
            'emailVerified' => $this->email_verified_at !== null,
            'twoFactorEnabled' => $this->two_factor_confirmed_at !== null,
            'avatarUrl' => $this->avatar_path !== null
                ? Storage::disk('public')->url($this->avatar_path)
                : null,
            'joinedAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
