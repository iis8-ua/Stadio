<?php

namespace Database\Factories;

use App\Models\TwoFactorChallenge;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class TwoFactorChallengeFactory extends Factory
{
    protected $model = TwoFactorChallenge::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'token_hash' => hash('sha256', Str::random(40)),
            'context' => 'web',
            'device_name' => null,
            'expires_at' => now()->addMinutes(5),
            'consumed_at' => null,
            'attempts' => 0,
        ];
    }
}
