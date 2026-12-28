<?php

namespace App\Services\Auth;

use App\Models\AccountActionToken;
use App\Models\AccountEmail;
use App\Models\User;
use App\Models\UserProfile;
use App\Notifications\AccountAccessNotification;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\TooManyRequestsHttpException;

class AccountService
{
    private const ROLES = ['client', 'trainer', 'admin', 'reception', 'maintenance'];

    private const PROFILES = ['personal', 'class_instructor', 'fitness_instructor', 'sports_monitor'];

    private const DEFAULT_PREFERENCES = [
        'theme' => 'system',
        'language' => 'es',
        'weightUnit' => 'kg',
        'notifications' => [
            'email' => true,
            'push' => true,
            'inApp' => true,
        ],
    ];

    public function __construct(
        private readonly AuditService $auditService,
        private readonly PermissionService $permissionService,
    ) {}

    public function createAccount(
        User $actor,
        string $email,
        string $name,
        string $role = 'client',
        array $profiles = [],
        ?string $lastName = null,
        ?int $clientId = null,
        ?int $employeeId = null,
    ): User {
        //comprueba que el tipo de usuario puede crear
        $this->ensureCanManageAccounts($actor, $role);

        $normalizedEmail = strtolower(trim($email));
        $normalizedProfiles = array_values(array_unique($profiles));

        $validator = Validator::make(
            [
                'email' => $normalizedEmail,
                'name' => trim($name),
                'last_name' => $lastName,
                'role' => $role,
                'profiles' => $normalizedProfiles,
            ],
            [
                'email' => ['required', 'string', 'email', 'max:255'],
                'name' => ['required', 'string', 'max:255'],
                'last_name' => ['nullable', 'string', 'max:255'],
                'role' => ['required', 'string', Rule::in(self::ROLES)],
                'profiles' => ['array'],
                'profiles.*' => ['string', Rule::in(self::PROFILES)],
            ],
        );

        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        if ($role !== 'trainer' && $normalizedProfiles !== []) {
            throw ValidationException::withMessages([
                'profiles' => ['Solo el personal docente puede tener perfiles.'],
            ]);
        }

        if ($role === 'trainer' && $normalizedProfiles === []) {
            throw ValidationException::withMessages([
                'profiles' => ['Selecciona al menos un perfil docente.'],
            ]);
        }

        if (User::query()->where('email', $normalizedEmail)->exists()) {
            throw ValidationException::withMessages([
                'email' => ['Ya existe una cuenta con ese correo electrónico.'],
            ]);
        }

        [$user, $plainToken] = DB::transaction(function () use (
            $actor,
            $normalizedEmail,
            $name,
            $lastName,
            $role,
            $normalizedProfiles,
            $clientId,
            $employeeId,
        ): array {
            $user = User::query()->create([
                'email' => $normalizedEmail,
                'name' => trim($name),
                'last_name' => $lastName,
                'password' => Str::random(64),
                'role' => $role,
                'status' => 'pending_activation',
                'active_profile' => $role === 'trainer' ? $normalizedProfiles[0] : null,
                'email_verified_at' => null,
                'preferences' => self::DEFAULT_PREFERENCES,
                'client_id' => $clientId,
                'employee_id' => $employeeId,
            ]);

            foreach ($normalizedProfiles as $profile) {
                UserProfile::query()->create([
                    'user_id' => $user->getKey(),
                    'profile' => $profile,
                ]);
            }

            $plainToken = $this->issueActivationToken($user);
            $emailRecord = $this->recordAccessEmail($user, $actor, 'access');

            $this->auditService->log(
                'account.created',
                $actor,
                'user',
                $user->getKey(),
                ['role' => $role, 'profiles' => $normalizedProfiles],
            );

            $this->auditService->log(
                'account.access_email_sent',
                $actor,
                'user',
                $user->getKey(),
                ['email_id' => $emailRecord->getKey(), 'type' => 'access'],
            );

            return [$user, $plainToken];
        });

        $this->sendAccessNotification($user, $plainToken);

        return $user->load('profiles');
    }

    public function resendAccessEmail(User $user, User $actor): AccountEmail
    {
        $this->ensureCanManageAccounts($actor, $user->role);

        if ($user->status !== 'pending_activation') {
            throw ValidationException::withMessages([
                'account' => ['La cuenta no está pendiente de activación.'],
            ]);
        }

        $key = 'account-access-resend:'.$actor->getKey().':'.$user->getKey();
        $maxAttempts = max(
            1,
            (int) config('security.rate_limits.account_access_email_per_minute', 5),
        );

        if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
            $seconds = max(1, RateLimiter::availableIn($key));

            throw new TooManyRequestsHttpException(
                $seconds,
                'Demasiados reenvíos de correo de acceso. Inténtalo de nuevo más tarde.',
            );
        }

        RateLimiter::hit($key, 60);

        [$emailRecord, $plainToken] = DB::transaction(function () use ($user, $actor): array {
            $plainToken = $this->issueActivationToken($user);
            $emailRecord = $this->recordAccessEmail($user, $actor, 'resend_access');

            $this->auditService->log(
                'account.access_email_resent',
                $actor,
                'user',
                $user->getKey(),
                ['email_id' => $emailRecord->getKey(), 'type' => 'resend_access'],
            );

            return [$emailRecord, $plainToken];
        });

        $this->sendAccessNotification($user, $plainToken);

        return $emailRecord;
    }

    public function activateAccount(string $token, string $password): User
    {
        if (! PasswordPolicy::passes($password)) {
            throw ValidationException::withMessages([
                'password' => [PasswordPolicy::message()],
            ]);
        }

        $actionToken = AccountActionToken::query()
            ->where('type', 'activation')
            ->where('token_hash', hash('sha256', $token))
            ->first();

        if ($actionToken === null
            || $actionToken->used_at !== null
            || now()->greaterThanOrEqualTo($actionToken->expires_at)) {
            throw ValidationException::withMessages([
                'token' => ['El enlace de activación no es válido o ha caducado.'],
            ]);
        }

        $user = $actionToken->user;

        if ($user === null || $user->status !== 'pending_activation') {
            throw ValidationException::withMessages([
                'token' => ['El enlace de activación no es válido o ha caducado.'],
            ]);
        }

        DB::transaction(function () use ($actionToken, $user, $password): void {
            $updated = AccountActionToken::query()
                ->whereKey($actionToken->getKey())
                ->whereNull('used_at')
                ->update(['used_at' => now()]);

            if ($updated === 0) {
                throw ValidationException::withMessages([
                    'token' => ['El enlace de activación no es válido o ha caducado.'],
                ]);
            }

            $user->forceFill([
                'password' => Hash::make($password),
                'status' => 'active',
            ])->save();

            $this->auditService->log(
                'account.activated',
                $user,
                'user',
                $user->getKey(),
            );
        });

        return $user->refresh();
    }

    private function ensureCanManageAccounts(User $actor, string $targetRole): void
    {
        //en principio solo pueden crear el admin y el de recepcion
        if (! in_array($actor->role, ['admin', 'reception'], true)) {
            throw new AuthorizationException;
        }

        //a no ser que se le de los permisos (el admin los dé) a empleados y/o clientes
        $permission = $targetRole === 'client' ? 'clientes.crear' : 'empleados.crear';

        if (! $this->permissionService->hasPermission($actor, $permission)) {
            throw new AuthorizationException;
        }
    }

    //crea token de activación al crear una cuenta
    private function issueActivationToken(User $user): string
    {
        $user->accountActionTokens()
            ->where('type', 'activation')
            ->whereNull('used_at')
            ->update(['used_at' => now()]);

        $plainToken = Str::random(64);
        $ttlMinutes = (int) config('security.action_tokens.activation_ttl_minutes', 1440);

        $user->accountActionTokens()->create([
            'type' => 'activation',
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addMinutes($ttlMinutes),
            'used_at' => null,
        ]);

        return $plainToken;
    }

    //crea el email para que pueda activar su cuenta
    private function recordAccessEmail(User $user, User $actor, string $type): AccountEmail
    {
        return AccountEmail::query()->create([
            'user_id' => $user->getKey(),
            'recipient_email' => $user->email,
            'type' => $type,
            'subject' => 'Activa tu cuenta de STADIO',
            'body_preview' => 'Hola '.$user->name.', hemos creado tu cuenta de acceso a STADIO. Abre el enlace de activación para establecer tu contraseña.',
            'created_by' => $actor->getKey(),
            'sent_at' => now(),
        ]);
    }

    private function sendAccessNotification(User $user, string $plainToken): void
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5173'), '/');
        $activationUrl = $frontendUrl.'/activate-account?'.http_build_query(['token' => $plainToken]);

        $user->notify(new AccountAccessNotification($activationUrl, $user->name));
    }
}
