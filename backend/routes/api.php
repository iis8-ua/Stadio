<?php

use App\Http\Controllers\Api\Auth\AccountActivationController;
use App\Http\Controllers\Api\Auth\ActiveProfileController;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Auth\PasswordResetController;
use App\Http\Controllers\Api\Auth\ProfileController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/activate-account', [AccountActivationController::class, 'activate']);
Route::post('/auth/forgot-password', [PasswordResetController::class, 'forgotPassword']);
Route::post('/auth/reset-password', [PasswordResetController::class, 'resetPassword']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::patch('/me/active-profile', [ActiveProfileController::class, 'update']);
    Route::put('/me/password', [ProfileController::class, 'updatePassword']);
});
