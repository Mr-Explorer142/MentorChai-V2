<?php

namespace App\Console\Commands;

use App\Models\Session;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('sessions:prune-pending-payments {--hours=24}')]
#[Description('Cancel instant-booking sessions whose payment never completed')]
class PrunePendingPayments extends Command
{
    /**
     * Sessions abandoned at the gateway (failed redirect, closed tab,
     * gateway unreachable) stay `pending` forever otherwise. Close them
     * out older than the given threshold so dashboards/stats stay honest.
     */
    public function handle(): int
    {
        $hours = max(0, (int) $this->option('hours'));
        $cutoff = now()->subHours($hours);

        // Only sessions that actually went to the gateway (tran_id set) —
        // mentor-created/seeded sessions never had a payment attempt.
        $count = Session::query()
            ->where('payment_status', 'pending')
            ->whereNotNull('tran_id')
            ->where('created_at', '<=', $cutoff)
            ->update([
                'payment_status' => 'cancelled',
                'status' => 'cancelled',
            ]);

        $this->info("Cancelled {$count} abandoned pending-payment session(s) older than {$hours} hour(s).");

        return self::SUCCESS;
    }
}
