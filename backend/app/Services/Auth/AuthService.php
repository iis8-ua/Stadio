<?php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function __construct(private readonly AuditService $auditService) {}

    public function loginWeb(string $email, string $password): User
    {
        $user = User::query()
            ->where('email', strtolower(trim($email)))
            ->first();

        //si el usuario no existe o no es correcta la contraseña
        if ($user === null || ! Hash::check($password, $user->password) || $user->status !== 'active') {
            throw ValidationException::withMessages([
                'email' => ['Las credenciales no son correctas.'],
            ]);
        }

        Auth::guard('web')->login($user);

        //si tiene sesion se le regenera
        if (request()->hasSession()) {
            request()->session()->regenerate();
            request()->session()->put('auth.last_activity', now()->timestamp);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        //entrada en el log con este inicio de sesion 
        $this->auditService->log(
            'auth.login',
            $user,
            'user',
            $user->getKey(),
            ['role' => $user->role],
            request()->ip(),
        );

        return $user->load('profiles');
    }
}
