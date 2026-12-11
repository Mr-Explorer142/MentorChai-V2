<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\SessionStatusUpdated;
use App\Http\Controllers\Controller;
use App\Http\Requests\Session\StoreSessionRequest;
use App\Http\Requests\Session\UpdateSessionStatusRequest;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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

        $session->update(['status' => $request->validated('status')]);
        $session->load(['mentor.mentorProfile', 'student.studentProfile', 'review']);

        event(new SessionStatusUpdated($session));

        return response()->json(['data' => new SessionResource($session)]);
    }

    public function destroy(Request $request, Session $session): JsonResponse
    {
        $this->authorize('delete', $session);
        $session->delete();

        return response()->json(['message' => 'Session deleted.']);
    }
}
