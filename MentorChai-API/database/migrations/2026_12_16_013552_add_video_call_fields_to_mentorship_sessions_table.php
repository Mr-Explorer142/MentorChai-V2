<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mentorship_sessions', function (Blueprint $table) {
            $table->timestamp('video_end_requested_at')->nullable()->after('paid_at');
            $table->unsignedBigInteger('video_end_requested_by')->nullable()->after('video_end_requested_at');
            $table->timestamp('mentor_left_at')->nullable()->after('video_end_requested_by');
            $table->timestamp('student_left_at')->nullable()->after('mentor_left_at');
        });
    }

    public function down(): void
    {
        Schema::table('mentorship_sessions', function (Blueprint $table) {
            $table->dropColumn(['video_end_requested_at', 'video_end_requested_by', 'mentor_left_at', 'student_left_at']);
        });
    }
};
