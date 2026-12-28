<?php

namespace App\Services\Auth;

class PasswordPolicy
{
    public static function passes(string $password): bool
    {
        $config = config('security.password_policy', []);
        $minLength = (int) ($config['min_length'] ?? 8);

        if (mb_strlen($password) < $minLength) {
            return false;
        }

        if (($config['require_mixed_case'] ?? true)
            && ! (preg_match('/[a-z]/', $password) === 1 && preg_match('/[A-Z]/', $password) === 1)) {
            return false;
        }

        if (($config['require_numbers'] ?? true) && preg_match('/\d/', $password) !== 1) {
            return false;
        }

        if (($config['require_symbols'] ?? false) && preg_match('/[^A-Za-z0-9]/', $password) !== 1) {
            return false;
        }

        return true;
    }

    public static function message(): string
    {
        $config = config('security.password_policy', []);
        $minLength = (int) ($config['min_length'] ?? 8);
        $requirements = ["al menos {$minLength} caracteres"];

        if ($config['require_mixed_case'] ?? true) {
            $requirements[] = 'mayúsculas y minúsculas';
        }

        if ($config['require_numbers'] ?? true) {
            $requirements[] = 'al menos un número';
        }

        if ($config['require_symbols'] ?? false) {
            $requirements[] = 'al menos un símbolo';
        }

        return 'La contraseña debe tener '.implode(', ', $requirements).'.';
    }
}
