<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Review\StoreReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Session;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\ValidationException;

class ReviewController extends Controller
{
    public function store(StoreReviewRequest $request, Session $session): JsonResponse
    {
        $user = $request->user();

        if ($user->id !== $session->student_id) {
            abort(403, 'Only the booked student can review this session.');
        }

        // Completed, or the student has already left the video call
        // (post-call review prompt fires on leave; under the
        // both-leave rule the session flips to completed only once
        // the mentor leaves too).
        if ($session->status !== 'completed' && $session->student_left_at === null) {
            throw ValidationException::withMessages(['session' => ['Only completed sessions can be reviewed.']]);
        }

        if ($session->review()->exists()) {
            throw ValidationException::withMessages(['session' => ['This session has already been reviewed.']]);
        }

        $review = $session->review()->create([
            ...$request->validated(),
            'mentor_id' => $session->mentor_id,
            'student_id' => $user->id,
        ]);

        // Keep the mentor's cached rating in sync.
        $mentorProfile = $session->mentor->mentorProfile;
        if ($mentorProfile) {
            $mentorProfile->update([
                'rating_cache' => round($mentorProfile->reviews()->avg('rating') ?? 0, 2),
            ]);
        }

        $review->load('student');

        return (new ReviewResource($review))->response()->setStatusCode(201);
    }
}
