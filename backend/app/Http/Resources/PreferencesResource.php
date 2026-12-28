<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PreferencesResource extends JsonResource
{
    public const DEFAULTS = [
        'theme' => 'system',
        'language' => 'es',
        'weightUnit' => 'kg',
        'notifications' => [
            'email' => true,
            'push' => true,
            'inApp' => true,
        ],
    ];

    public static function normalized(mixed $preferences): array
    {
        $stored = is_array($preferences) ? $preferences : [];
        $notifications = is_array($stored['notifications'] ?? null) ? $stored['notifications'] : [];

        return [
            'theme' => in_array($stored['theme'] ?? null, ['light', 'dark', 'system'], true)
                ? $stored['theme']
                : self::DEFAULTS['theme'],
            'language' => in_array($stored['language'] ?? null, ['es', 'en'], true)
                ? $stored['language']
                : self::DEFAULTS['language'],
            'weightUnit' => in_array($stored['weightUnit'] ?? null, ['kg', 'lb'], true)
                ? $stored['weightUnit']
                : self::DEFAULTS['weightUnit'],
            'notifications' => [
                'email' => (bool) ($notifications['email'] ?? self::DEFAULTS['notifications']['email']),
                'push' => (bool) ($notifications['push'] ?? self::DEFAULTS['notifications']['push']),
                'inApp' => (bool) ($notifications['inApp'] ?? self::DEFAULTS['notifications']['inApp']),
            ],
        ];
    }

    public function toArray(Request $request): array
    {
        return self::normalized($this->resource->preferences);
    }
}
