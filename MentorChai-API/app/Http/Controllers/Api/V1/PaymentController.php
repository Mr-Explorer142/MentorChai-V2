<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\SessionStatusUpdated;
use App\Http\Controllers\Controller;
use App\Models\Session;
use App\Notifications\SessionPaidNotification;
use App\Services\SslCommerzService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;

/**
 * SSLCommerz browser callbacks + IPN. These are called by SSLCommerz
 * (no Sanctum token), so trust comes from re-validating with the
 * gateway — never from the callback payload alone. All outcomes are
 * idempotent: a paid session stays paid on repeat calls.
 */
class PaymentController extends Controller
{
    public function success(Request $request, SslCommerzService $payment): RedirectResponse
    {
        $session = $this->sessionFromCallback($request);

        if ($session && $session->payment_status !== 'paid' && $payment->validateCallback($session, $request->all())) {
            $this->markPaid($session, $request->string('val_id')->toString());
        } elseif ($session && $session->payment_status !== 'paid') {
            Log::warning('SSLCommerz success callback failed validation.', [
                'session_id' => $session->id,
                'tran_id' => $request->string('tran_id')->toString(),
                'status' => $request->string('status')->toString(),
            ]);
        }

        $paid = $session && $session->payment_status === 'paid';

        return redirect($this->frontendUrl($paid ? 'success' : 'failed', $session?->id));
    }

    public function fail(Request $request): RedirectResponse
    {
        return $this->close($request, 'failed');
    }

    public function cancel(Request $request): RedirectResponse
    {
        return $this->close($request, 'cancelled');
    }

    public function ipn(Request $request, SslCommerzService $payment): Response
    {
        $session = $this->sessionFromCallback($request);

        if ($session && $session->payment_status !== 'paid' && $payment->validateCallback($session, $request->all())) {
            $this->markPaid($session, $request->string('val_id')->toString());
        }

        return response('OK', 200);
    }

    private function close(Request $request, string $paymentStatus): RedirectResponse
    {
        $session = $this->sessionFromCallback($request);

        if ($session && $session->payment_status === 'pending') {
            $session->forceFill(['payment_status' => $paymentStatus])->saveQuietly();
        }

        return redirect($this->frontendUrl($paymentStatus, $session?->id));
    }

    private function markPaid(Session $session, string $valId): void
    {
        $session->forceFill([
            'payment_status' => 'paid',
            'val_id' => $valId !== '' ? $valId : $session->val_id,
            'paid_at' => now(),
        ])->save();

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        // markPaid() only runs on the pending→paid transition, so the
        // mentor is notified exactly once even if IPN + success both fire.
        // Notify first, then broadcast best-effort — a broadcast outage
        // must never skip the notification or fail the payment redirect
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

    private function sessionFromCallback(Request $request): ?Session
    {
        $tranId = $request->string('tran_id')->toString();

        return $tranId !== '' ? Session::where('tran_id', $tranId)->first() : null;
    }

    private function frontendUrl(string $payment, ?int $sessionId): string
    {
        $base = rtrim((string) (config('services.frontend_url') ?? env('FRONTEND_URL', 'http://localhost:5173')), '/');

        return $base.'/dashboard?payment='.$payment.($sessionId ? '&session='.$sessionId : '');
    }
}
