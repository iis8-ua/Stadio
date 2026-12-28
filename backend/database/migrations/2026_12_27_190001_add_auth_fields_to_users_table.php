<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('last_name')->nullable();
            $table->string('role')->default('client')->index();
            $table->string('status')->default('pending_activation')->index();
            $table->string('active_profile')->nullable();
            $table->string('phone')->nullable();
            $table->string('sex')->nullable();
            $table->date('birth_date')->nullable();
            $table->string('address')->nullable();
            $table->string('city')->nullable();
            $table->string('postal_code', 10)->nullable();
            $table->string('goal')->nullable();
            $table->decimal('weight', 5, 2)->nullable();
            $table->decimal('target_weight', 5, 2)->nullable();
            $table->string('frequency')->nullable();
            $table->json('skills')->nullable();
            $table->json('certifications')->nullable();
            $table->string('languages')->nullable();
            $table->text('bio')->nullable();
            $table->string('avatar_path')->nullable();
            $table->json('preferences')->nullable();
            $table->text('two_factor_secret')->nullable();
            $table->text('two_factor_recovery_codes')->nullable();
            $table->timestamp('two_factor_confirmed_at')->nullable();
            $table->timestamp('last_login_at')->nullable();
            $table->unsignedBigInteger('client_id')->nullable()->index();
            $table->unsignedBigInteger('employee_id')->nullable()->index();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['role']);
            $table->dropIndex(['status']);
            $table->dropIndex(['client_id']);
            $table->dropIndex(['employee_id']);
            $table->dropColumn([
                'last_name',
                'role',
                'status',
                'active_profile',
                'phone',
                'sex',
                'birth_date',
                'address',
                'city',
                'postal_code',
                'goal',
                'weight',
                'target_weight',
                'frequency',
                'skills',
                'certifications',
                'languages',
                'bio',
                'avatar_path',
                'preferences',
                'two_factor_secret',
                'two_factor_recovery_codes',
                'two_factor_confirmed_at',
                'last_login_at',
                'client_id',
                'employee_id',
            ]);
        });
    }
};
