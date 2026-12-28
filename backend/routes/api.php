<?php

use App\Http\Controllers\Api\Auth\AccountActivationController;
use App\Http\Controllers\Api\Auth\ActiveProfileController;
use App\Http\Controllers\Api\Auth\AuthController;
use Illuminate\Support\Facades\Route;

Route::post('/auth/login', [AuthController::class, 'login']);
Route::post('/auth/activate-account', [AccountActivationController::class, 'activate']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::patch('/me/active-profile', [ActiveProfileController::class, 'update']);
});
