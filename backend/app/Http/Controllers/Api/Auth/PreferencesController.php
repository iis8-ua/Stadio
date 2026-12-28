<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\UpdatePreferencesRequest;
use App\Http\Resources\PreferencesResource;
use App\Services\Auth\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PreferencesController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(
            (new PreferencesResource($request->user()))->resolve($request),
        );
    }

    public function update(UpdatePreferencesRequest $request, AuditService $auditService): JsonResponse
    {
        $user = $request->user();
        $current = PreferencesResource::normalized($user->preferences);
        $input = $request->validated();
        $next = $current;

        foreach (['theme', 'language', 'weightUnit'] as $field) {
            if (array_key_exists($field, $input)) {
                $next[$field] = $input[$field];
            }
        }

        if (isset($input['notifications']) && is_array($input['notifications'])) {
            $next['notifications'] = array_merge($current['notifications'], $input['notifications']);
        }

        $user->forceFill(['preferences' => $next])->save();

        $auditService->log(
            'auth.preferences_updated',
            $user,
            'user',
            $user->getKey(),
            ['fields' => array_keys($input)],
            $request->ip(),
        );

        return response()->json(
            (new PreferencesResource($user->refresh()))->resolve($request),
        );
    }
}
