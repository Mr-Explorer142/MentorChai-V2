<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mentor_profiles', function (Blueprint $table) {
            $table->text('cover_url')->nullable();
            $table->string('cover_public_id')->nullable();
        });

        Schema::table('student_profiles', function (Blueprint $table) {
            $table->text('cover_url')->nullable();
            $table->string('cover_public_id')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('mentor_profiles', function (Blueprint $table) {
            $table->dropColumn(['cover_url', 'cover_public_id']);
        });

        Schema::table('student_profiles', function (Blueprint $table) {
            $table->dropColumn(['cover_url', 'cover_public_id']);
        });
    }
};
