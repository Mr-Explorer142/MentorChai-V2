<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_seen_at')->nullable()->after('role');
        });

        $educationLevels = ['ssc', 'hsc', 'bachelor', 'honors', 'masters', 'phd', 'other'];
        $occupations = ['student', 'teacher', 'job_holder', 'freelancer', 'business', 'other'];

        Schema::table('mentor_profiles', function (Blueprint $table) use ($educationLevels, $occupations) {
            $table->enum('highest_education_level', $educationLevels)->nullable();
            $table->json('education_history')->nullable();
            $table->time('preferred_working_hours_from')->nullable();
            $table->time('preferred_working_hours_to')->nullable();
            $table->json('working_days')->nullable();
            $table->enum('occupation_type', $occupations)->nullable();
            $table->string('occupation_detail')->nullable();
            $table->string('occupation_proof_path')->nullable();
            $table->string('nid_photo_path')->nullable();
            $table->boolean('is_verified')->default(false);
            $table->unsignedTinyInteger('completion_percent')->default(0);
        });

        Schema::table('student_profiles', function (Blueprint $table) use ($educationLevels, $occupations) {
            $table->text('avatar_url')->nullable();
            $table->string('avatar_public_id')->nullable();
            $table->enum('current_education_level', $educationLevels)->nullable();
            $table->string('institution_name')->nullable();
            $table->enum('occupation_type', $occupations)->nullable();
            $table->string('occupation_detail')->nullable();
            $table->string('occupation_proof_path')->nullable();
            $table->string('nid_photo_path')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('last_seen_at');
        });

        Schema::table('mentor_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'highest_education_level', 'education_history',
                'preferred_working_hours_from', 'preferred_working_hours_to', 'working_days',
                'occupation_type', 'occupation_detail', 'occupation_proof_path',
                'nid_photo_path', 'is_verified', 'completion_percent',
            ]);
        });

        Schema::table('student_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'avatar_url', 'avatar_public_id', 'current_education_level', 'institution_name',
                'occupation_type', 'occupation_detail', 'occupation_proof_path', 'nid_photo_path',
            ]);
        });
    }
};
