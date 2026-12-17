<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\VerifyEmailRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\EmailVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private readonly EmailVerificationService $emailVerificationService) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        $data = $request->validated();

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => $data['role'],
            'last_seen_at' => now(),
        ]);

        if ($user->isMentor()) {
            $user->mentorProfile()->create([
                'headline' => $data['headline'] ?? 'Mentor',
                'bio' => $data['bio'] ?? null,
                'expertise' => $data['expertise'] ?? [],
                'hourly_rate' => $data['hourly_rate'] ?? 0,
            ]);
        } else {
            $user->studentProfile()->create([
                'bio' => $data['bio'] ?? null,
                'learning_goals' => $data['learning_goals'] ?? null,
            ]);
        }

        $this->emailVerificationService->sendVerificationCodeBestEffort($user, respectRateLimits: false);

        $user->load(['mentorProfile', 'studentProfile']);
        $token = $user->createToken('mentorchai-token', ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'data' => new UserResource($user),
            'token' => $token,
            'token_type' => 'Bearer',
            'needs_email_verification' => true,
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', $request->validated('email'))->first();

        if (! $user || ! $user->password || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $needsVerification = ! $user->hasVerifiedEmail();

        if ($needsVerification) {
            // Refresh the code only when the resend limits allow it.
            $this->emailVerificationService->sendVerificationCodeBestEffort($user);
        }

        $user->update(['last_seen_at' => now()]);
        $user->load(['mentorProfile', 'studentProfile']);

        $expiresAt = $request->boolean('remember')
            ? now()->addDays(30)
            : now()->addDay();

        $token = $user->createToken('mentorchai-token', ['*'], $expiresAt)->plainTextToken;

        return response()->json([
            'data' => new UserResource($user),
            'token' => $token,
            'token_type' => 'Bearer',
            'needs_email_verification' => $needsVerification,
        ]);
    }

    /** Verify the 6-digit code sent to the user's email. */
    public function verifyEmail(VerifyEmailRequest $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            $user->load(['mentorProfile', 'studentProfile']);

            return response()->json([
                'message' => 'Email already verified.',
                'data' => new UserResource($user),
                'needs_email_verification' => false,
            ]);
        }

        $this->emailVerificationService->verifyCode($user, $request->validated('code'));

        $user->load(['mentorProfile', 'studentProfile']);

        return response()->json([
            'message' => 'Email verified successfully.',
            'data' => new UserResource($user),
            'needs_email_verification' => false,
        ]);
    }

    /** Issue a fresh verification code (rate-limited in the service). */
    public function resendVerification(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Email already verified.',
                'needs_email_verification' => false,
            ]);
        }

        $this->emailVerificationService->sendVerificationCode($user);

        return response()->json([
            'message' => 'A new verification code has been sent to your email.',
            'needs_email_verification' => true,
        ]);
    }

    /** Presence heartbeat — the UI pings this periodically while logged in. */
    public function presence(Request $request): JsonResponse
    {
        $request->user()->update(['last_seen_at' => now()]);

        return response()->json([
            'data' => [
                'is_online' => true,
                'last_seen_at' => now()->toIso8601String(),
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['mentorProfile', 'studentProfile']);

        return response()->json(['data' => new UserResource($user)]);
    }
}
