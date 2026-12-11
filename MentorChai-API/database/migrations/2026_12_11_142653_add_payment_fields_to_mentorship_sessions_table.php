<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('mentorship_sessions', function (Blueprint $table) {
            $table->string('payment_status', 20)->default('pending')->after('price');
            $table->string('tran_id')->nullable()->unique()->after('payment_status');
            $table->string('val_id')->nullable()->after('tran_id');
            $table->timestamp('paid_at')->nullable()->after('val_id');
            $table->index('payment_status');
        });
    }

    public function down(): void
    {
        Schema::table('mentorship_sessions', function (Blueprint $table) {
            $table->dropIndex(['payment_status']);
            $table->dropColumn(['payment_status', 'tran_id', 'val_id', 'paid_at']);
        });
    }
};
