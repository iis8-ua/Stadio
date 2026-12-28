<?php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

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

    public function validateCredentials(string $email, string $password): User
    {
        $user = User::query()
            ->where('email', strtolower(trim($email)))
            ->first();

        if ($user === null || ! Hash::check($password, $user->password) || $user->status !== 'active') {
            throw ValidationException::withMessages([
                'email' => ['Las credenciales no son correctas.'],
            ]);
        }

        return $user;
    }

    public function completeWebLogin(User $user): User
    {
        Auth::guard('web')->login($user);

        if (request()->hasSession()) {
            request()->session()->regenerate();
            request()->session()->put('auth.last_activity', now()->timestamp);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        $this->auditService->log(
            'auth.login',
            $user,
            'user',
            $user->getKey(),
            ['role' => $user->role, 'channel' => 'web', 'two_factor' => true],
            request()->ip(),
        );

        return $user->load('profiles');
    }

    public function issueToken(User $user, string $deviceName): string
    {
        $ability = (string) config('security.tokens.ability', 'api:access');
        $expirationMinutes = max(1, (int) config('security.tokens.expiration_minutes', 43200));

        $token = $user->createToken(
            $deviceName,
            [$ability],
            now()->addMinutes($expirationMinutes),
        );

        $user->forceFill(['last_login_at' => now()])->save();

        $this->auditService->log(
            'auth.login',
            $user,
            'user',
            $user->getKey(),
            ['role' => $user->role, 'channel' => 'token'],
            request()->ip(),
        );

        return $token->plainTextToken;
    }

    public function logout(Request $request): void
    {
        $user = $request->user();

        if ($user === null) {
            return;
        }

        //mira si tiene token
        $viaBearer = $request->bearerToken() !== null;

        if ($viaBearer) {
            $token = $user->currentAccessToken();

            //hacer logout es borrar el token del usuario
            if ($token instanceof PersonalAccessToken) {
                $token->delete();
            }
        } else {
            Auth::guard('web')->logout();

            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }
        }

        $this->auditService->log(
            'auth.logout',
            $user,
            'user',
            $user->getKey(),
            ['channel' => $viaBearer ? 'bearer' : 'session'],
            $request->ip(),
        );
    }
}
