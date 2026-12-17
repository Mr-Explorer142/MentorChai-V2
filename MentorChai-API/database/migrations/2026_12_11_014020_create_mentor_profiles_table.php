<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mentor_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete()->unique();
            $table->string('headline');
            $table->text('bio')->nullable();
            $table->json('expertise')->nullable();
            $table->decimal('hourly_rate', 8, 2)->default(0);
            $table->text('avatar_url')->nullable();
            $table->string('avatar_public_id')->nullable();
            $table->decimal('rating_cache', 3, 2)->default(0);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mentor_profiles');
    }
};
