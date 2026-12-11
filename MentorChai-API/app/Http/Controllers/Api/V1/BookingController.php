<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Session\BookSessionRequest;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use App\Models\User;
use App\Services\SslCommerzService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;

class BookingController extends Controller
{
    use AuthorizesRequests;

    /**
     * Instant booking: a student picks a topic + duration, we create a
     * pending-payment session and return the SSLCommerz payment URL.
     * The browser is then redirected to SSLCommerz to pay.
     */
    public function __invoke(BookSessionRequest $request, User $user, SslCommerzService $payment): JsonResponse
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

        $durationMinutes = (int) $request->validated('duration_minutes');
        $price = round((float) $profile->hourly_rate * ($durationMinutes / 60), 2);

        $session = Session::create([
            'title' => $request->validated('topic'),
            'mentor_id' => $user->id,
            'student_id' => $request->user()->id,
            'scheduled_at' => now(),
            'duration_minutes' => $durationMinutes,
            'status' => 'scheduled',
            'price' => $price,
            'payment_status' => 'pending',
        ]);

        $result = $payment->initiate($session, $request->user());

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        return response()->json([
            'data' => new SessionResource($session),
            'payment_url' => $result['payment_url'],
            'tran_id' => $result['tran_id'],
        ], 201);
    }
}
