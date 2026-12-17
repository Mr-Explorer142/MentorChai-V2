<?php

namespace Tests\Feature\Auth;

use App\Mail\VerificationCodeMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Mail::fake();
    }

    private function registerStudent(): array
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Verify Me',
            'email' => 'verify-me@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'student',
        ]);

        $response->assertCreated()
            ->assertJsonPath('needs_email_verification', true)
            ->assertJsonPath('data.email_verified', false);

        return [$response->json('token'), User::where('email', 'verify-me@example.com')->firstOrFail()];
    }

    private function mailedCode(): string
    {
        Mail::assertSentCount(1);
        $mailable = Mail::sent(VerificationCodeMail::class)->first();
        $this->assertInstanceOf(VerificationCodeMail::class, $mailable);

        return $mailable->code;
    }

    public function test_register_sends_six_digit_code_and_user_starts_unverified(): void
    {
        [$token, $user] = $this->registerStudent();

        $this->assertNull($user->email_verified_at);
        $this->assertMatchesRegularExpression('/^\d{6}$/', $this->mailedCode());
        $this->assertDatabaseHas('email_verification_codes', ['user_id' => $user->id]);

        // The limited token may still hit the allow-listed endpoints.
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me')
            ->assertOk();
    }

    public function test_unverified_user_is_blocked_from_core_features(): void
    {
        [$token] = $this->registerStudent();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/stats')
            ->assertForbidden()
            ->assertJsonPath('code', 'email_not_verified');

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->patchJson('/api/v1/profile/student', ['bio' => 'Sneaky update'])
            ->assertForbidden();
    }

    public function test_correct_code_verifies_email_and_unlocks_features(): void
    {
        [$token, $user] = $this->registerStudent();
        $code = $this->mailedCode();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/verify-email', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('needs_email_verification', false)
            ->assertJsonPath('data.email_verified', true);

        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertDatabaseMissing('email_verification_codes', ['user_id' => $user->id]);

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/stats')
            ->assertOk();
    }

    public function test_wrong_code_is_rejected_and_attempts_are_counted(): void
    {
        [$token, $user] = $this->registerStudent();
        $code = $this->mailedCode();
        $wrongCode = $code === '000000' ? '111111' : '000000';

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/verify-email', ['code' => $wrongCode])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('code');

        $this->assertDatabaseHas('email_verification_codes', [
            'user_id' => $user->id,
            'attempts' => 1,
        ]);
        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_five_wrong_attempts_invalidate_the_code(): void
    {
        [$token, $user] = $this->registerStudent();
        $code = $this->mailedCode();
        $wrongCode = $code === '000000' ? '111111' : '000000';

        foreach (range(1, 5) as $attempt) {
            $this->withHeader('Authorization', 'Bearer '.$token)
                ->postJson('/api/v1/auth/verify-email', ['code' => $wrongCode])
                ->assertUnprocessable();
        }

        $this->assertDatabaseMissing('email_verification_codes', ['user_id' => $user->id]);

        // Even the correct code no longer works.
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/verify-email', ['code' => $code])
            ->assertUnprocessable();

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_expired_code_is_rejected(): void
    {
        [$token, $user] = $this->registerStudent();
        $code = $this->mailedCode();

        $this->travel(6)->minutes();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/verify-email', ['code' => $code])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('code');

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_resend_issues_new_code_and_cooldown_is_enforced(): void
    {
        [$token, $user] = $this->registerStudent();
        $firstCode = $this->mailedCode();

        // Immediate resend hits the 60-second cooldown.
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/resend-verification')
            ->assertStatus(429);

        $this->travel(61)->seconds();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/resend-verification')
            ->assertOk()
            ->assertJsonPath('needs_email_verification', true);

        // The newest mailed code is the valid one.
        $mailable = Mail::sent(VerificationCodeMail::class)->last();
        $this->assertInstanceOf(VerificationCodeMail::class, $mailable);
        $newCode = $mailable->code;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/verify-email', ['code' => $newCode])
            ->assertOk();

        $this->assertNotNull($user->fresh()->email_verified_at);
        $this->assertNotSame($firstCode, $newCode); // sanity: a fresh code was issued
    }

    public function test_unverified_login_flags_needs_verification(): void
    {
        $user = User::factory()->unverified()->create([
            'email' => 'pending@example.com',
            'password' => bcrypt('password123'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'pending@example.com',
            'password' => 'password123',
        ])
            ->assertOk()
            ->assertJsonPath('needs_email_verification', true)
            ->assertJsonPath('data.email_verified', false);

        $this->assertDatabaseHas('email_verification_codes', ['user_id' => $user->id]);
    }

    public function test_verified_login_does_not_flag_verification(): void
    {
        User::factory()->create([
            'email' => 'done@example.com',
            'password' => bcrypt('password123'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'done@example.com',
            'password' => 'password123',
        ])
            ->assertOk()
            ->assertJsonPath('needs_email_verification', false);
    }

    public function test_malformed_code_fails_validation(): void
    {
        [$token] = $this->registerStudent();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/verify-email', ['code' => '12345'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('code');
    }
}
