<?php

namespace App\Http\Controllers\Api\V1;

use App\Events\SessionStatusUpdated;
use App\Events\SessionVideoMessage;
use App\Http\Controllers\Controller;
use App\Http\Resources\SessionResource;
use App\Models\Session;
use App\Services\AgoraService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Agora video-call signalling for a mentorship session.
 *
 * Joining is gated server-side on the session being paid (the same
 * `paid` flag both payment gateways set). Ending/completing uses a
 * both-leave rule: each side records its own leave, and the session
 * only flips to `completed` once both have left — so a network drop
 * (which never calls /leave) can't accidentally finish a session,
 * and the dropped side can simply rejoin with a fresh token.
 */
class VideoCallController extends Controller
{
    use AuthorizesRequests;

    public function token(Request $request, Session $session, AgoraService $agora): JsonResponse
    {
        $this->authorize('view', $session);
        $user = $request->user();

        abort_unless(
            $session->payment_status === 'paid',
            403,
            'This session has not been paid yet — video calling unlocks after successful payment.'
        );
        abort_unless(
            in_array($session->status, ['scheduled', 'live'], true),
            409,
            'This session is not joinable right now.'
        );

        $ownLeftAt = $user->id === $session->mentor_id ? $session->mentor_left_at : $session->student_left_at;
        abort_unless($ownLeftAt === null, 409, 'You have already left this call.');

        abort_unless($agora->isConfigured(), 503, 'Video calling is not configured yet.');

        if ($session->status === 'scheduled') {
            $session->update(['status' => 'live']);
            $this->broadcastStatus($session);
        }

        $channel = $agora->channelNameFor($session);

        return response()->json([
            'data' => [
                'app_id' => (string) config('services.agora.app_id'),
                'channel' => $channel,
                'uid' => $user->id,
                'token' => $agora->buildRtcToken($user->id, $channel),
                'expires_in' => AgoraService::TOKEN_EXPIRE_SECONDS,
                'is_mentor' => $user->id === $session->mentor_id,
            ],
        ]);
    }

    /**
     * One side asks to end the call. Broadcast (via
     * SessionStatusUpdated) so the other side's call screen shows
     * "the other participant ended — please leave"; the session
     * itself completes only when both sides have left.
     */
    public function end(Request $request, Session $session): JsonResponse
    {
        $this->authorize('view', $session);

        abort_unless(
            in_array($session->status, ['scheduled', 'live'], true),
            409,
            'This session has already ended.'
        );

        if ($session->video_end_requested_at === null) {
            $session->update([
                'video_end_requested_at' => now(),
                'video_end_requested_by' => $request->user()->id,
            ]);
        }

        $this->broadcastStatus($session);

        return $this->sessionResponse($session);
    }

    /**
     * Idempotent per-side leave. Completes the session once both
     * the mentor and the student have left.
     */
    public function leave(Request $request, Session $session): JsonResponse
    {
        $this->authorize('view', $session);
        $user = $request->user();
        $isMentor = $user->id === $session->mentor_id;

        $alreadyLeft = $isMentor ? $session->mentor_left_at !== null : $session->student_left_at !== null;

        if (! $alreadyLeft) {
            $session->forceFill($isMentor
                ? ['mentor_left_at' => now()]
                : ['student_left_at' => now()])->save();
        }

        $completed = false;
        if ($session->mentor_left_at !== null && $session->student_left_at !== null && $session->status !== 'completed') {
            $session->update(['status' => 'completed']);
            $completed = true;
        }

        if (! $alreadyLeft) {
            $this->broadcastStatus($session);
        }

        $session->load(['mentor.mentorProfile', 'student.studentProfile', 'review']);

        return response()->json([
            'data' => new SessionResource($session),
            'completed' => $completed || $session->status === 'completed',
        ]);
    }

    public function messages(Request $request, Session $session): JsonResponse
    {
        $this->authorize('view', $session);

        $messages = $session->messages()->with('user:id,name')->latest()->take(100)->get()->reverse()->values();

        return response()->json([
            'data' => $messages->map(fn ($message): array => [
                'id' => $message->id,
                'user_id' => $message->user_id,
                'user_name' => $message->user?->name,
                'body' => $message->body,
                'created_at' => $message->created_at?->toIso8601String(),
            ]),
        ]);
    }

    public function storeMessage(Request $request, Session $session): JsonResponse
    {
        $this->authorize('view', $session);

        abort_unless(
            in_array($session->status, ['scheduled', 'live'], true),
            409,
            'Chat is closed because this session has ended.'
        );

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:1000'],
        ]);

        $message = $session->messages()->create([
            'user_id' => $request->user()->id,
            'body' => trim($validated['body']),
        ]);
        $message->load('user:id,name');

        try {
            event(new SessionVideoMessage($session, $message));
        } catch (\Throwable $exception) {
            Log::error('Failed to broadcast video chat message.', [
                'session_id' => $session->id,
                'message_id' => $message->id,
                'error' => $exception->getMessage(),
            ]);
        }

        return response()->json([
            'data' => [
                'id' => $message->id,
                'user_id' => $message->user_id,
                'user_name' => $message->user?->name,
                'body' => $message->body,
                'created_at' => $message->created_at?->toIso8601String(),
            ],
        ], 201);
    }

    /**
     * Best-effort broadcast: a Reverb outage must never fail token
     * issuance, end/leave recording, or skip notifications.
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

    private function sessionResponse(Session $session): JsonResponse
    {
        $session->load(['mentor.mentorProfile', 'student.studentProfile', 'review']);

        return response()->json(['data' => new SessionResource($session)]);
    }
}
