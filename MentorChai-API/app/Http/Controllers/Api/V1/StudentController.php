<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ReviewResource;
use App\Http\Resources\UserResource;
use App\Models\Review;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class StudentController extends Controller
{
    public function show(User $user): JsonResponse
    {
        abort_unless($user->isStudent(), 404);

        $user->load('studentProfile')->loadCount('bookedSessions');

        return response()->json([
            'data' => new UserResource($user),
            'stats' => [
                'sessions_booked' => $user->booked_sessions_count,
                'sessions_completed' => $user->bookedSessions()->where('status', 'completed')->count(),
            ],
        ]);
    }

    public function reviews(User $user): JsonResponse
    {
        abort_unless($user->isStudent(), 404);

        $reviews = Review::query()
            ->where('student_id', $user->id)
            ->with(['mentor.mentorProfile', 'session'])
            ->latest()
            ->paginate(15);

        return ReviewResource::collection($reviews)->response();
    }
}
