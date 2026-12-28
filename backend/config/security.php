<?php

return [
    'session_idle_timeout_minutes' => (int) env('SESSION_IDLE_TIMEOUT_MINUTES', 30),

    'password_policy' => [
        'min_length' => (int) env('PASSWORD_MIN_LENGTH', 8),
        'require_mixed_case' => filter_var(env('PASSWORD_REQUIRE_MIXED_CASE', true), FILTER_VALIDATE_BOOLEAN),
        'require_numbers' => filter_var(env('PASSWORD_REQUIRE_NUMBERS', true), FILTER_VALIDATE_BOOLEAN),
        'require_symbols' => filter_var(env('PASSWORD_REQUIRE_SYMBOLS', false), FILTER_VALIDATE_BOOLEAN),
    ],

    'action_tokens' => [
        'activation_ttl_minutes' => (int) env('ACTIVATION_TOKEN_TTL_MINUTES', 1440),
        'email_verification_ttl_minutes' => (int) env('EMAIL_VERIFICATION_TOKEN_TTL_MINUTES', 1440),
        'password_reset_ttl_minutes' => (int) env('PASSWORD_RESET_TTL_MINUTES', 60),
    ],

    'two_factor' => [
        'challenge_ttl_minutes' => (int) env('TWO_FACTOR_CHALLENGE_TTL_MINUTES', 5),
        'challenge_max_attempts' => (int) env('TWO_FACTOR_CHALLENGE_MAX_ATTEMPTS', 5),
        'recovery_codes_count' => (int) env('TWO_FACTOR_RECOVERY_CODES_COUNT', 8),
        'required_for_admin' => filter_var(env('TWO_FACTOR_REQUIRED_FOR_ADMIN', true), FILTER_VALIDATE_BOOLEAN),
    ],

    'tokens' => [
        'expiration_minutes' => (int) env('SANCTUM_EXPIRATION_MINUTES', 43200),
        'ability' => env('SANCTUM_TOKEN_ABILITY', 'api:access'),
    ],

    'avatar' => [
        'max_size_kb' => (int) env('AVATAR_MAX_SIZE_KB', 2048),
        'allowed_mimes' => ['image/jpeg', 'image/png', 'image/webp'],
    ],

    'rate_limits' => [
        'login_per_minute' => (int) env('RATE_LIMIT_LOGIN_PER_MINUTE', 5),
        'password_reset_per_minute' => (int) env('RATE_LIMIT_PASSWORD_RESET_PER_MINUTE', 5),
        'verification_per_minute' => (int) env('RATE_LIMIT_VERIFICATION_PER_MINUTE', 5),
        'activation_per_minute' => (int) env('RATE_LIMIT_ACTIVATION_PER_MINUTE', 5),
        'two_factor_per_minute' => (int) env('RATE_LIMIT_TWO_FACTOR_PER_MINUTE', 5),
        'token_per_minute' => (int) env('RATE_LIMIT_TOKEN_PER_MINUTE', 10),
        'account_access_email_per_minute' => (int) env('RATE_LIMIT_ACCOUNT_ACCESS_EMAIL_PER_MINUTE', 5),
    ],
];
