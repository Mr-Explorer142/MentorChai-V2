<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Session\BookSessionRequest;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use App\Models\User;
use App\Notifications\SessionRequestedNotification;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;

class BookingController extends Controller
{
    use AuthorizesRequests;

    /**
     * A student requests a session: we create a `pending_approval`
     * session (price always computed server-side from the mentor's
     * hourly rate) and notify the mentor. No payment happens here —
     * the student pays only after the mentor accepts (see
     * SessionController::pay).
     */
    public function __invoke(BookSessionRequest $request, User $user): JsonResponse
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

        $studentNote = trim((string) $request->validated('student_note', ''));

        $session = Session::create([
            'title' => $request->validated('topic'),
            'student_note' => $studentNote !== '' ? $studentNote : null,
            'mentor_id' => $user->id,
            'student_id' => $request->user()->id,
            'scheduled_at' => now(),
            'duration_minutes' => $durationMinutes,
            'status' => 'pending_approval',
            'price' => $price,
            'payment_status' => 'pending',
            'payment_gateway' => $request->validated('gateway'),
        ]);

        $session->load(['mentor.mentorProfile', 'student.studentProfile']);

        $user->notify(new SessionRequestedNotification($session));

        return (new SessionResource($session))->response()->setStatusCode(201);
    }
}
