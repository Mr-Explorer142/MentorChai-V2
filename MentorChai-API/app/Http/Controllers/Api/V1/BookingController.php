<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Session\BookSessionRequest;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use App\Models\User;
use App\Services\ExchangeRateService;
use App\Services\PaddleService;
use App\Services\SslCommerzService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;

class BookingController extends Controller
{
    use AuthorizesRequests;

    /**
     * Instant booking: a student picks a topic + duration, we create a
     * pending-payment session, then hand off to the chosen gateway —
     * SSLCommerz (BDT redirect) or Paddle (USD overlay transaction,
     * converted at the live Frankfurter rate). Price is always computed
     * server-side from the mentor's hourly rate.
     */
    public function __invoke(BookSessionRequest $request, User $user, SslCommerzService $sslcommerz, PaddleService $paddle, ExchangeRateService $rates): JsonResponse
    {
        abort_unless($user->isMentor(), 404);
        $this->authorize('book', [Session::class, $user]);

        $user->load('mentorProfile');
        $profile = $user->mentorProfile;

        abort_unless(
            $profile && $profile->isListed() && (float) $profile->hourly_rate > 0,
            422,
            'This mentor is not available for booking right now.'
        );
        abort_unless($user->is_online, 422, 'This mentor is currently offline.');

        $gateway = $request->validated('gateway') ?? 'sslcommerz';
        $durationMinutes = (int) $request->validated('duration_minutes');
        $price = round((float) $profile->hourly_rate * ($durationMinutes / 60), 2);

        $rateInfo = null;
        if ($gateway === 'paddle') {
            abort_unless($paddle->isConfigured(), 503, 'Paddle payments are not configured.');
            $rateInfo = $rates->bdtToUsdRate();
            abort_if($rateInfo === null, 503, 'Currency conversion is unavailable right now — please pay with SSLCommerz instead.');
        }

        $session = Session::create([
            'title' => $request->validated('topic'),
            'mentor_id' => $user->id,
            'student_id' => $request->user()->id,
            'scheduled_at' => now(),
            'duration_minutes' => $durationMinutes,
            'status' => 'scheduled',
            'price' => $price,
            'payment_status' => 'pending',
            'payment_gateway' => $gateway,
        ]);

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        if ($gateway === 'paddle') {
            $result = $paddle->createTransaction($session, $request->user(), $rateInfo);
            $session->refresh();

            return response()->json([
                'data' => new SessionResource($session),
                'gateway' => 'paddle',
                'transaction_id' => $result['transaction_id'],
                'paddle_amount_cents' => $result['amount_cents'],
                'exchange_rate' => (float) $session->exchange_rate,
                'exchange_rate_date' => $session->exchange_rate_date?->toDateString(),
            ], 201);
        }

        $result = $sslcommerz->initiate($session, $request->user());

        return response()->json([
            'data' => new SessionResource($session),
            'gateway' => 'sslcommerz',
            'payment_url' => $result['payment_url'],
            'tran_id' => $result['tran_id'],
        ], 201);
    }
}
