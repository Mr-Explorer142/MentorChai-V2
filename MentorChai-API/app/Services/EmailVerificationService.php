<?php

namespace App\Services;

use App\Mail\VerificationCodeMail;
use App\Models\EmailVerificationCode;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class EmailVerificationService
{
    public const CODE_EXPIRY_MINUTES = 5;

    public const MAX_VERIFY_ATTEMPTS = 5;

    public const RESEND_COOLDOWN_SECONDS = 60;

    public const MAX_SENDS_PER_HOUR = 5;

    /**
     * Generate a fresh 6-digit code (invalidating any previous one) and
     * email it to the user. Throws a 429-flavoured validation exception
     * when the resend cooldown / hourly cap is hit.
     */
    public function sendVerificationCode(User $user, bool $respectRateLimits = true): EmailVerificationCode
    {
        $existing = $user->verificationCode()->first();

        if ($respectRateLimits && $existing) {
            $this->assertCanSend($existing);
        }

        $plainCode = (string) random_int(100000, 999999);

        $sentCount = 1;
        $windowStartedAt = now();

        if ($existing) {
            if ($existing->sent_window_started_at && $existing->sent_window_started_at->greaterThanOrEqualTo(now()->subHour())) {
                $sentCount = $existing->sent_count + 1;
                $windowStartedAt = $existing->sent_window_started_at;
            }
        }

        $verificationCode = EmailVerificationCode::query()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'code_hash' => hash('sha256', $plainCode),
                'expires_at' => now()->addMinutes(self::CODE_EXPIRY_MINUTES),
                'attempts' => 0,
                'sent_count' => $sentCount,
                'sent_window_started_at' => $windowStartedAt,
            ],
        );

        // Synchronous on purpose: a queued mail could arrive after expiry.
        Mail::to($user->email)->send(new VerificationCodeMail($plainCode, $user->name));

        return $verificationCode;
    }

    /**
     * Best-effort send used on register/login: rate-limit hits and mail
     * failures are logged, never surfaced (the user can always resend).
     */
    public function sendVerificationCodeBestEffort(User $user, bool $respectRateLimits = true): void
    {
        try {
            $this->sendVerificationCode($user, $respectRateLimits);
        } catch (ValidationException $exception) {
            Log::info('Email verification code not sent (rate limited).', [
                'user_id' => $user->id,
                'errors' => $exception->errors(),
            ]);
        } catch (\Throwable $exception) {
            Log::warning('Failed to send email verification code.', [
                'user_id' => $user->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    /**
     * Verify a submitted code. On success the user is marked verified and
     * the code is consumed. Throws ValidationException otherwise.
     */
    public function verifyCode(User $user, string $code): void
    {
        $verificationCode = $user->verificationCode()->first();

        if (! $verificationCode) {
            throw ValidationException::withMessages([
                'code' => ['No verification code is active for this account. Please request a new code.'],
            ]);
        }

        if ($verificationCode->isExpired()) {
            $verificationCode->delete();

            throw ValidationException::withMessages([
                'code' => ['This verification code has expired. Please request a new code.'],
            ]);
        }

        if (! hash_equals($verificationCode->code_hash, hash('sha256', $code))) {
            $verificationCode->increment('attempts');

            if ($verificationCode->attempts >= self::MAX_VERIFY_ATTEMPTS) {
                $verificationCode->delete();

                throw ValidationException::withMessages([
                    'code' => ['Too many incorrect attempts. Please request a new verification code.'],
                ]);
            }

            throw ValidationException::withMessages([
                'code' => ['The verification code is incorrect.'],
            ]);
        }

        $verificationCode->delete();
        $user->markEmailAsVerified();
    }

    /** @throws ValidationException */
    private function assertCanSend(EmailVerificationCode $existing): void
    {
        if ($existing->updated_at->greaterThan(now()->subSeconds(self::RESEND_COOLDOWN_SECONDS))) {
            throw ValidationException::withMessages([
                'code' => ['Please wait a minute before requesting another code.'],
            ])->status(429);
        }

        $withinHour = $existing->sent_window_started_at
            && $existing->sent_window_started_at->greaterThanOrEqualTo(now()->subHour());

        if ($withinHour && $existing->sent_count >= self::MAX_SENDS_PER_HOUR) {
            throw ValidationException::withMessages([
                'code' => ['You have requested too many codes. Please try again later.'],
            ])->status(429);
        }
    }
}
