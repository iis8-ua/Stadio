<?php

namespace App\Http\Requests\Auth;

use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateRolePermissionsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'roles' => ['required', 'array', 'min:1'],
            'roles.*.role' => [
                'required',
                'string',
                'distinct',
                Rule::in([
                    'admin',
                    'reception',
                    'maintenance',
                    'trainer',
                    'class_instructor',
                    'fitness_instructor',
                    'sports_monitor',
                    'client',
                ]),
            ],
            'roles.*.permissions' => ['required', 'array'],
            'roles.*.permissions.*' => ['string', Rule::in(RolePermissionSeeder::ALL_PERMISSIONS)],
        ];
    }
}
