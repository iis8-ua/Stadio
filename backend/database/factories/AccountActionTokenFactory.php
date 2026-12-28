<?php

namespace Database\Factories;

use App\Models\AccountActionToken;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class AccountActionTokenFactory extends Factory
{
    protected $model = AccountActionToken::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'type' => 'activation',
            'token_hash' => hash('sha256', Str::random(40)),
            'expires_at' => now()->addDay(),
            'used_at' => null,
        ];
    }
}
