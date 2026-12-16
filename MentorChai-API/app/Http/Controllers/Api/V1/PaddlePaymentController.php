<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\SessionStatusUpdated;
use App\Http\Controllers\Controller;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use App\Notifications\SessionPaidNotification;
use App\Services\ExchangeRateService;
use App\Services\PaddleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Paddle endpoints: public exchange-rate quote (for the booking form's USD
 * estimate), authenticated verify-on-return, and the signature-verified
 * webhook. Only a server-fetched transaction or a signed webhook can mark
 * a session paid — the browser's checkout event is never trusted.
 */
class PaddlePaymentController extends Controller
{
    /** Public: cached live BDT→USD rate for display purposes. */
    public function exchangeRate(ExchangeRateService $rates): JsonResponse
    {
        $rateInfo = $rates->bdtToUsdRate();

        abort_if($rateInfo === null, 503, 'Exchange rate is unavailable right now.');

        return response()->json([
            'data' => [
                'base' => 'BDT',
                'quote' => 'USD',
                'rate' => $rateInfo['rate'],
                'date' => $rateInfo['date'],
                'source' => $rateInfo['source'],
            ],
        ]);
    }

    /** Authenticated: confirm payment after the Paddle overlay completes. */
    public function verify(Request $request, PaddleService $paddle): JsonResponse
    {
        $validated = $request->validate([
            'session_id' => ['required', 'integer'],
            'transaction_id' => ['required', 'string', 'max:64'],
        ]);

        $session = Session::where('id', $validated['session_id'])
            ->where('student_id', $request->user()->id)
            ->where('payment_gateway', 'paddle')
            ->first();

        abort_if($session === null, 404, 'Booking session not found.');

        if ($session->payment_status !== 'paid') {
            $transaction = $paddle->fetchTransaction($validated['transaction_id']);

            if ($transaction === null || ! $paddle->transactionPaysSession($session, $transaction)) {
                Log::warning('Paddle verify-on-return did not confirm payment yet.', [
                    'session_id' => $session->id,
                    'transaction_id' => $validated['transaction_id'],
                    'fetched_status' => $transaction['status'] ?? null,
                    'fetched_id' => $transaction['id'] ?? null,
                ]);
                abort(422, 'Paddle payment could not be verified for this booking yet.');
            }

            $this->markPaid($session);
        }

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        return response()->json(['data' => new SessionResource($session)]);
    }

    /** Public (signature-verified): Paddle transaction webhooks. */
    public function webhook(Request $request, PaddleService $paddle): JsonResponse
    {
        $rawBody = $request->getContent();
        $signature = (string) $request->header('Paddle-Signature', '');

        abort_unless($paddle->verifyWebhookSignature($rawBody, $signature), 400, 'Invalid webhook signature.');

        $payload = $request->json()->all();
        $eventType = (string) ($payload['event_type'] ?? '');
        $data = $payload['data'] ?? null;

        // `transaction.paid` fires while the transaction is briefly in
        // the `paid` status; `transaction.completed` fires right after
        // processing finishes. Accept both (markPaid is idempotent, so
        // the mentor is still notified exactly once).
        if (in_array($eventType, ['transaction.paid', 'transaction.completed'], true) && is_array($data)) {
            $session = $this->sessionFromTransaction($data);

            if ($session !== null && $session->payment_status !== 'paid'
                && $paddle->transactionPaysSession($session, $data)) {
                $this->markPaid($session);
            } elseif ($session !== null && $session->payment_status !== 'paid') {
                Log::warning('Paddle payment webhook did not verify for its session.', [
                    'session_id' => $session->id,
                    'transaction_id' => $data['id'] ?? null,
                ]);
            }
        }

        return response()->json(['received' => true]);
    }

    /** @param array<string, mixed> $transaction */
    private function sessionFromTransaction(array $transaction): ?Session
    {
        $customData = $transaction['custom_data'] ?? null;
        $sessionId = is_array($customData) ? ($customData['session_id'] ?? null) : null;

        if (is_numeric($sessionId)) {
            $session = Session::where('payment_gateway', 'paddle')->find((int) $sessionId);
            if ($session !== null) {
                return $session;
            }
        }

        $transactionId = $transaction['id'] ?? null;

        return filled($transactionId)
            ? Session::where('paddle_transaction_id', $transactionId)->first()
            : null;
    }

    private function markPaid(Session $session): void
    {
        $session->forceFill([
            'payment_status' => 'paid',
            'paid_at' => now(),
        ])->save();

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        // Only reached on the pending→paid transition (verify + webhook
        // both guard on it), so the mentor is notified exactly once.
        // Notify first, then broadcast best-effort — a broadcast outage
        // must never skip the notification or fail payment confirmation
        // (the database notification row is written synchronously).
        try {
            $session->mentor?->notify(new SessionPaidNotification($session));
        } catch (\Throwable $exception) {
            Log::error('Failed to notify mentor of paid session.', [
                'session_id' => $session->id,
                'error' => $exception->getMessage(),
            ]);
        }

        try {
            event(new SessionStatusUpdated($session));
        } catch (\Throwable $exception) {
            Log::error('Failed to broadcast paid session status.', [
                'session_id' => $session->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
