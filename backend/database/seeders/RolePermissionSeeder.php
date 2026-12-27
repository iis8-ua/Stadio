<?php

namespace Database\Seeders;

use App\Models\RolePermission;
use Illuminate\Database\Seeder;

class RolePermissionSeeder extends Seeder
{
    private const ALL_PERMISSIONS = [
        'dashboard.ver',
        'dashboard.administrar',
        'clientes.ver',
        'clientes.crear',
        'clientes.editar',
        'clientes.eliminar',
        'clientes.gestionar',
        'empleados.ver',
        'empleados.crear',
        'empleados.editar',
        'empleados.eliminar',
        'empleados.gestionar',
        'clases.ver',
        'clases.crear',
        'clases.editar',
        'clases.eliminar',
        'clases.gestionar',
        'deportes.ver_reservas',
        'deportes.crear',
        'deportes.editar',
        'deportes.eliminar',
        'deportes.gestionar',
        'reservas.ver',
        'reservas.reservar',
        'reservas.gestionar',
        'reservas.eliminar',
        'reservas.administrar',
        'promociones.ver',
        'promociones.crear',
        'promociones.editar',
        'promociones.eliminar',
        'promociones.gestionar',
        'instalaciones.ver',
        'instalaciones.crear',
        'instalaciones.editar',
        'instalaciones.eliminar',
        'sala.gestionar',
        'analitica.ver',
        'ia.usar',
        'notificaciones.ver',
        'notificaciones.gestionar',
        'configuracion.ver',
        'config.editar',
        'roles.gestionar',
    ];

    public function run(): void
    {
        $roles = [
            'admin' => self::ALL_PERMISSIONS,
            'reception' => $this->receptionPermissions(),
            'maintenance' => ['dashboard.ver'],
            'trainer' => [
                'dashboard.ver',
                'clientes.ver',
                'clientes.crear',
                'clientes.editar',
                'clientes.gestionar',
                'clases.ver',
                'clases.editar',
                'clases.gestionar',
                'deportes.ver_reservas',
                'deportes.gestionar',
                'reservas.ver',
                'reservas.gestionar',
                'instalaciones.ver',
                'sala.gestionar',
                'analitica.ver',
                'ia.usar',
            ],
            'class_instructor' => [
                'dashboard.ver',
                'clases.ver',
                'clases.crear',
                'clases.editar',
                'clases.gestionar',
                'deportes.ver_reservas',
                'instalaciones.ver',
            ],
            'fitness_instructor' => [
                'dashboard.ver',
                'instalaciones.ver',
                'instalaciones.editar',
                'sala.gestionar',
            ],
            'sports_monitor' => [
                'dashboard.ver',
                'deportes.ver_reservas',
                'deportes.editar',
                'reservas.ver',
                'instalaciones.ver',
            ],
            'client' => ['reservas.reservar', 'ia.usar'],
        ];

        foreach ($roles as $role => $permissions) {
            RolePermission::query()->updateOrCreate(
                ['role' => $role],
                ['permissions' => array_values($permissions)],
            );
        }
    }

    private function receptionPermissions(): array
    {
        return array_values(array_filter(
            self::ALL_PERMISSIONS,
            fn (string $permission): bool => ! str_starts_with($permission, 'promociones.')
                && ! str_starts_with($permission, 'instalaciones.')
                && $permission !== 'sala.gestionar'
                && ! str_starts_with($permission, 'configuracion.')
                && $permission !== 'config.editar'
                && $permission !== 'roles.gestionar'
        ));
    }
}
