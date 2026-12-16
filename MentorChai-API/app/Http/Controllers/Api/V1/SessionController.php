<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\SessionStatusUpdated;
use App\Http\Controllers\Controller;
use App\Http\Requests\Session\PaySessionRequest;
use App\Http\Requests\Session\RespondSessionRequest;
use App\Http\Requests\Session\StoreSessionRequest;
use App\Http\Requests\Session\UpdateSessionStatusRequest;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use App\Notifications\SessionAcceptedNotification;
use App\Notifications\SessionRejectedNotification;
use App\Services\ExchangeRateService;
use App\Services\PaddleService;
use App\Services\SslCommerzService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SessionController extends Controller
{
    use AuthorizesRequests;

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Session::query()->with(['mentor.mentorProfile', 'student.studentProfile', 'review']);

        if ($user->isMentor()) {
            $query->where('mentor_id', $user->id);
        } else {
            $query->where('student_id', $user->id);
        }

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        $sessions = $query->orderBy('scheduled_at')->paginate((int) $request->query('per_page', 15));

        return SessionResource::collection($sessions)->response();
    }

    public function store(StoreSessionRequest $request): JsonResponse
    {
        $this->authorize('create', Session::class);

        $session = Session::create([
            ...$request->validated(),
            'mentor_id' => $request->user()->id,
            'status' => 'scheduled',
        ]);

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        return (new SessionResource($session))->response()->setStatusCode(201);
    }

    public function show(Request $request, Session $session): JsonResponse
    {
        $this->authorize('view', $session);
        $session->load(['mentor.mentorProfile', 'student.studentProfile', 'review.student']);

        return response()->json(['data' => new SessionResource($session)]);
    }

    public function updateStatus(UpdateSessionStatusRequest $request, Session $session): JsonResponse
    {
        $this->authorize('update', $session);

        $newStatus = $request->validated('status');

        // Guard against resurrecting finished sessions (e.g. a stale
        // Join button PATCHing completed -> live). Terminal states
        // stay terminal; same-status writes are idempotent no-ops.
        $allowedTransitions = [
            'pending_approval' => ['pending_approval', 'scheduled', 'cancelled'],
            'scheduled' => ['scheduled', 'live', 'completed', 'cancelled'],
            'live' => ['live', 'completed', 'cancelled'],
            'completed' => ['completed'],
            'cancelled' => ['cancelled'],
            'rejected' => ['rejected'],
        ];

        abort_unless(
            in_array($newStatus, $allowedTransitions[$session->status] ?? [], true),
            409,
            "A {$session->status} session cannot move to {$newStatus}."
        );

        $session->update(['status' => $newStatus]);
        $session->load(['mentor.mentorProfile', 'student.studentProfile', 'review']);

        $this->broadcastStatus($session);

        return response()->json(['data' => new SessionResource($session)]);
    }

    /**
     * Mentor accepts or rejects a `pending_approval` request. The student
     * is notified either way; on accept the session becomes `scheduled`
     * (still unpaid) so its Pay Now button appears.
     */
    public function respond(RespondSessionRequest $request, Session $session): JsonResponse
    {
        $this->authorize('respond', $session);

        abort_unless(
            $session->status === 'pending_approval',
            409,
            'This session request has already been responded to.'
        );

        $accepted = $request->validated('action') === 'accept';
        $session->update(['status' => $accepted ? 'scheduled' : 'rejected']);
        $session->load(['mentor.mentorProfile', 'student.studentProfile', 'review']);

        // Notify first (database row is written synchronously), then
        // broadcast best-effort — a broadcast outage must never skip
        // the notification or fail the mentor's response.
        if ($session->student !== null) {
            try {
                $session->student->notify(new ($accepted ? SessionAcceptedNotification::class : SessionRejectedNotification::class)($session));
            } catch (\Throwable $exception) {
                Log::error('Failed to notify student of mentor response.', [
                    'session_id' => $session->id,
                    'error' => $exception->getMessage(),
                ]);
            }
        }

        $this->broadcastStatus($session);

        return response()->json(['data' => new SessionResource($session)]);
    }

    /**
     * Student pays for an accepted (`scheduled`, unpaid) session. This is
     * where the gateway hand-off moved from booking: SSLCommerz redirect
     * or a fresh Paddle transaction (rate fetched at pay time). Failed /
     * cancelled attempts may retry; each attempt mints a new tran_id /
     * transaction server-side.
     */
    public function pay(PaySessionRequest $request, Session $session, SslCommerzService $sslcommerz, PaddleService $paddle, ExchangeRateService $rates): JsonResponse
    {
        $this->authorize('pay', $session);

        abort_unless(
            $session->status === 'scheduled',
            422,
            'This session cannot be paid yet — it must be accepted by the mentor first.'
        );
        abort_unless(
            in_array($session->payment_status, ['pending', 'failed', 'cancelled'], true),
            422,
            'This session has already been paid.'
        );

        $gateway = $request->validated('gateway');
        $session->forceFill(['payment_gateway' => $gateway])->saveQuietly();

        if ($gateway === 'paddle') {
            abort_unless($paddle->isConfigured(), 503, 'Paddle payments are not configured.');
            $rateInfo = $rates->bdtToUsdRate();
            abort_if($rateInfo === null, 503, 'Currency conversion is unavailable right now — please pay with SSLCommerz instead.');

            $result = $paddle->createTransaction($session, $request->user(), $rateInfo);
            $session->refresh()->load(['mentor.mentorProfile', 'student.studentProfile']);

            return response()->json([
                'data' => new SessionResource($session),
                'gateway' => 'paddle',
                'transaction_id' => $result['transaction_id'],
                'paddle_amount_cents' => $result['amount_cents'],
                'exchange_rate' => (float) $session->exchange_rate,
                'exchange_rate_date' => $session->exchange_rate_date?->toDateString(),
            ]);
        }

        $result = $sslcommerz->initiate($session, $request->user());
        $session->refresh()->load(['mentor.mentorProfile', 'student.studentProfile']);

        return response()->json([
            'data' => new SessionResource($session),
            'gateway' => 'sslcommerz',
            'payment_url' => $result['payment_url'],
            'tran_id' => $result['tran_id'],
        ]);
    }

    /**
     * Best-effort broadcast: log and continue on failure so the
     * request (and any notification already sent) never fails
     * because Reverb is unreachable.
     */
    private function broadcastStatus(Session $session): void
    {
        try {
            event(new SessionStatusUpdated($session));
        } catch (\Throwable $exception) {
            Log::error('Failed to broadcast session status.', [
                'session_id' => $session->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    public function destroy(Request $request, Session $session): JsonResponse
    {
        $this->authorize('delete', $session);
        $session->delete();

        return response()->json(['message' => 'Session deleted.']);
    }
}
