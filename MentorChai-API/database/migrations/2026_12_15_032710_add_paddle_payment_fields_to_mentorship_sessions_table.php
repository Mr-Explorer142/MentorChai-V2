<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('mentorship_sessions', function (Blueprint $table) {
            $table->string('payment_gateway', 20)->default('sslcommerz')->after('payment_status');
            $table->string('paddle_transaction_id')->nullable()->unique()->after('payment_gateway');
            $table->unsignedInteger('paddle_amount_cents')->nullable()->after('paddle_transaction_id');
            $table->decimal('exchange_rate', 14, 10)->nullable()->after('paddle_amount_cents');
            $table->date('exchange_rate_date')->nullable()->after('exchange_rate');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('mentorship_sessions', function (Blueprint $table) {
            $table->dropColumn(['payment_gateway', 'paddle_transaction_id', 'paddle_amount_cents', 'exchange_rate', 'exchange_rate_date']);
        });
    }
};
