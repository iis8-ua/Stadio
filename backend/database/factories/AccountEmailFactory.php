<?php

namespace Database\Factories;

use App\Models\AccountEmail;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class AccountEmailFactory extends Factory
{
    protected $model = AccountEmail::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'recipient_email' => fake()->unique()->safeEmail(),
            'type' => 'access',
            'subject' => 'Bienvenido a STADIO',
            'body_preview' => 'Enlace de activación enmascarado',
            'created_by' => null,
            'sent_at' => now(),
        ];
    }
}
