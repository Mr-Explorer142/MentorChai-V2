<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Student bookings now start as `pending_approval` (mentor must
     * accept/reject) and may end as `rejected`. Only MySQL enforces the
     * enum; SQLite stores a varchar check that Laravel can alter natively.
     */
    public function up(): void
    {
        // Gateway is chosen at Pay Now time, not at booking time.
        Schema::table('mentorship_sessions', function ($table) {
            $table->string('payment_gateway', 20)->nullable()->default(null)->change();
        });

        if (DB::connection()->getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE mentorship_sessions MODIFY status ENUM('pending_approval','scheduled','live','completed','cancelled','rejected') NOT NULL DEFAULT 'scheduled'");
        } else {
            Schema::table('mentorship_sessions', function ($table) {
                $table->enum('status', ['pending_approval', 'scheduled', 'live', 'completed', 'cancelled', 'rejected'])->default('scheduled')->change();
            });
        }
    }

    public function down(): void
    {
        Schema::table('mentorship_sessions', function ($table) {
            $table->string('payment_gateway', 20)->default('sslcommerz')->change();
        });

        if (DB::connection()->getDriverName() === 'mysql') {
            DB::statement("UPDATE mentorship_sessions SET status = 'cancelled' WHERE status IN ('pending_approval', 'rejected')");
            DB::statement("ALTER TABLE mentorship_sessions MODIFY status ENUM('scheduled','live','completed','cancelled') NOT NULL DEFAULT 'scheduled'");
        } else {
            DB::table('mentorship_sessions')->whereIn('status', ['pending_approval', 'rejected'])->update(['status' => 'cancelled']);
            Schema::table('mentorship_sessions', function ($table) {
                $table->enum('status', ['scheduled', 'live', 'completed', 'cancelled'])->default('scheduled')->change();
            });
        }
    }
};
