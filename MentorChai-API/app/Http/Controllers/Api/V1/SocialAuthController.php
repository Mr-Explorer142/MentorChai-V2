<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\SocialAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class SocialAuthController extends Controller
{
    public function __construct(private readonly SocialAuthService $socialAuthService) {}

    /** Exchange the one-time code from the OAuth callback for a Sanctum token. */
    public function exchange(Request $request): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string'],
        ]);

        $payload = $this->socialAuthService->consumeCode($data['code']);

        if (! $payload) {
            throw ValidationException::withMessages([
                'code' => ['This sign-in link has expired or was already used. Please try again.'],
            ]);
        }

        $user = User::query()->findOrFail($payload['user_id']);
        $user->load(['mentorProfile', 'studentProfile']);

        $expiresAt = ($payload['remember'] ?? false)
            ? now()->addDays(30)
            : now()->addDay();

        $token = $user->createToken('mentorchai-token', ['*'], $expiresAt)->plainTextToken;

        return response()->json([
            'data' => new UserResource($user),
            'token' => $token,
            'token_type' => 'Bearer',
        ]);
    }
}
