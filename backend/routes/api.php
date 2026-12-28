<?php

use App\Http\Controllers\Api\Auth\AccountActivationController;
use App\Http\Controllers\Api\Auth\ActiveProfileController;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Auth\AvatarController;
use App\Http\Controllers\Api\Auth\EmailVerificationController;
use App\Http\Controllers\Api\Auth\PasswordResetController;
use App\Http\Controllers\Api\Auth\PreferencesController;
use App\Http\Controllers\Api\Auth\ProfileController;
use App\Http\Controllers\Api\Auth\RolePermissionController;
use App\Http\Controllers\Api\Auth\TwoFactorController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/token', [AuthController::class, 'token']);
Route::post('/auth/2fa/verify', [TwoFactorController::class, 'verify']);
Route::post('/auth/activate-account', [AccountActivationController::class, 'activate']);
Route::post('/auth/forgot-password', [PasswordResetController::class, 'forgotPassword']);
Route::post('/auth/reset-password', [PasswordResetController::class, 'resetPassword']);
Route::post('/auth/verify-email', [EmailVerificationController::class, 'verify']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [ProfileController::class, 'show']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/me/2fa/setup', [TwoFactorController::class, 'setup']);
    Route::post('/me/2fa/confirm', [TwoFactorController::class, 'confirm']);
});

Route::middleware(['auth:sanctum', 'admin.2fa'])->group(function (): void {
    Route::patch('/me', [ProfileController::class, 'update']);
    Route::post('/auth/resend-verification', [EmailVerificationController::class, 'resend']);
    Route::patch('/me/active-profile', [ActiveProfileController::class, 'update']);
    Route::put('/me/password', [ProfileController::class, 'updatePassword']);
    Route::get('/me/preferences', [PreferencesController::class, 'show']);
    Route::patch('/me/preferences', [PreferencesController::class, 'update']);
    Route::post('/me/avatar', [AvatarController::class, 'upload']);
    Route::delete('/me/avatar', [AvatarController::class, 'destroy']);
    Route::delete('/me/2fa', [TwoFactorController::class, 'disable']);
    Route::post('/me/2fa/recovery-codes', [TwoFactorController::class, 'regenerateRecoveryCodes']);
});

Route::middleware(['auth:sanctum', 'admin.2fa', 'permission:roles.gestionar'])->group(function (): void {
    Route::get('/settings/roles', [RolePermissionController::class, 'index']);
    Route::put('/settings/roles', [RolePermissionController::class, 'update']);
});
