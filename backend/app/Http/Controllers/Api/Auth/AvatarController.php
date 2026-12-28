<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

class AvatarController extends Controller
{
    public function upload(Request $request, AuditService $auditService): JsonResponse
    {
        $maxSizeKb = max(1, (int) config('security.avatar.max_size_kb', 2048));

        $request->validate([
            'file' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:'.$maxSizeKb],
        ]);

        $user = $request->user();
        $file = $request->file('file');
        $path = $file->store('avatars', 'public');

        if ($user->avatar_path !== null) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $user->forceFill(['avatar_path' => $path])->save();

        $auditService->log(
            'auth.avatar_updated',
            $user,
            'user',
            $user->getKey(),
            [],
            $request->ip(),
        );

        return response()->json([
            'avatarUrl' => Storage::disk('public')->url($path),
        ]);
    }

    public function destroy(Request $request, AuditService $auditService): Response
    {
        $user = $request->user();

        if ($user->avatar_path !== null) {
            Storage::disk('public')->delete($user->avatar_path);
            $user->forceFill(['avatar_path' => null])->save();
        }

        $auditService->log(
            'auth.avatar_deleted',
            $user,
            'user',
            $user->getKey(),
            [],
            $request->ip(),
        );

        return response()->noContent();
    }
}
