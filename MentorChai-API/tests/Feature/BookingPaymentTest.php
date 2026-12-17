<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\MentorProfile;
use App\Models\Session;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BookingPaymentTest extends TestCase
{
    use RefreshDatabase;

    private User $mentor;

    private User $student;

    private const STORE_PASSWORD = 'test_store_password';

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.sslcommerz.store_id' => 'teststore', 'services.sslcommerz.store_password' => self::STORE_PASSWORD, 'services.sslcommerz.testmode' => true]);
        config(['services.frontend_url' => 'http://localhost:5173']);

        $this->mentor = User::factory()->mentor()->create(['last_seen_at' => now()]);
        $this->student = User::factory()->student()->create();

        $profile = MentorProfile::factory()->create([
            'user_id' => $this->mentor->id,
            'expertise' => ['Laravel', 'React'],
            'hourly_rate' => 400,
            'is_verified' => true,
        ]);
        Achievement::factory()->create(['mentor_profile_id' => $profile->id]);
        $profile->recomputeCompletion();
        $profile->refresh();
        $this->assertSame(100, (int) $profile->completion_percent);
    }

    private function fakeGatewayInitiate(): void
    {
        Http::fake([
            'sandbox.sslcommerz.com/gwprocess/*' => Http::response(['status' => 'SUCCESS', 'GatewayPageURL' => 'https://sandbox.sslcommerz.com/pay/abc'], 200),
        ]);
    }

    public function test_student_booking_creates_pending_approval_request_with_server_side_price(): void
    {
        $response = $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 90]);

        $response->assertCreated()
            ->assertJsonPath('data.title', 'Laravel')
            ->assertJsonPath('data.price', 600)
            ->assertJsonPath('data.duration_minutes', 90)
            ->assertJsonPath('data.status', 'pending_approval')
            ->assertJsonPath('data.payment_status', 'pending')
            ->assertJsonMissingPath('payment_url');

        $this->assertDatabaseHas('mentorship_sessions', ['mentor_id' => $this->mentor->id, 'student_id' => $this->student->id, 'price' => 600, 'status' => 'pending_approval']);
        $this->assertSame(1, $this->mentor->fresh()->notifications()->count());
    }

    public function test_student_can_pay_after_mentor_accepts_and_get_payment_url(): void
    {
        $this->fakeGatewayInitiate();
        $session = $this->acceptedSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])
            ->assertOk()
            ->assertJsonPath('gateway', 'sslcommerz')
            ->assertJsonPath('payment_url', 'https://sandbox.sslcommerz.com/pay/abc');

        $this->assertNotNull($session->refresh()->tran_id);
    }

    public function test_booking_rejects_topic_outside_expertise_and_bad_duration(): void
    {
        $this->fakeGatewayInitiate();

        $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Astrology', 'duration_minutes' => 60])
            ->assertUnprocessable()->assertJsonValidationErrors('topic');

        $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 15])
            ->assertUnprocessable()->assertJsonValidationErrors('duration_minutes');

        $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 240])
            ->assertUnprocessable()->assertJsonValidationErrors('duration_minutes');
    }

    public function test_mentor_created_session_duration_is_30_to_180_minutes(): void
    {
        $payload = fn (int $minutes) => [
            'title' => 'Manual session',
            'scheduled_at' => now()->addDay()->toDateTimeString(),
            'duration_minutes' => $minutes,
            'price' => 400,
        ];

        foreach ([15, 45, 240] as $minutes) {
            $this->actingAs($this->mentor, 'sanctum')
                ->postJson('/api/v1/sessions', $payload($minutes))
                ->assertUnprocessable()
                ->assertJsonValidationErrors('duration_minutes');
        }

        $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/v1/sessions', $payload(180))
            ->assertCreated()
            ->assertJsonPath('data.duration_minutes', 180);
    }

    public function test_mentor_cannot_book_and_guest_cannot_book(): void
    {
        $this->fakeGatewayInitiate();

        $this->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 60])
            ->assertUnauthorized();

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 60])
            ->assertForbidden();
    }

    public function test_success_callback_marks_paid_once_and_is_idempotent(): void
    {
        $session = $this->pendingSession();
        Http::fake([
            'sandbox.sslcommerz.com/validator/*' => Http::response(['status' => 'VALID', 'tran_id' => $session->tran_id, 'amount' => '600.00'], 200),
        ]);

        $payload = $this->validCallbackPayload($session);

        $this->call('POST', route('payments.sslcommerz.success'), $payload)
            ->assertRedirect('http://localhost:5173/dashboard?payment=success&session='.$session->id);

        $session->refresh();
        $this->assertSame('paid', $session->payment_status);
        $this->assertSame('VAL123', $session->val_id);
        $this->assertNotNull($session->paid_at);

        // Repeat call (ipn + success) must not change anything.
        $this->call('POST', route('payments.sslcommerz.ipn'), $payload)->assertOk();
        $this->call('POST', route('payments.sslcommerz.success'), $payload)
            ->assertRedirect('http://localhost:5173/dashboard?payment=success&session='.$session->id);
        $session->refresh();
        $this->assertSame('paid', $session->payment_status);
    }

    public function test_success_callback_accepts_validated_status_and_ignores_bad_verify_sign_when_validator_confirms(): void
    {
        $session = $this->pendingSession();
        Http::fake(['sandbox.sslcommerz.com/validator/*' => Http::response(['status' => 'VALIDATED', 'tran_id' => $session->tran_id, 'amount' => '600.00', 'currency_type' => 'BDT'], 200)]);

        $payload = $this->validCallbackPayload($session);
        $payload['verify_sign'] = 'bad-signature';

        $this->call('POST', route('payments.sslcommerz.success'), $payload)
            ->assertRedirect('http://localhost:5173/dashboard?payment=success&session='.$session->id);

        $session->refresh();
        $this->assertSame('paid', $session->payment_status);
    }

    public function test_success_callback_notifies_mentor_even_when_broadcasting_fails(): void
    {
        // Simulate Reverb being unreachable: broadcasts throw fast.
        config([
            'broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.options.host' => '127.0.0.1',
            'broadcasting.connections.reverb.options.port' => 9,
            'broadcasting.connections.reverb.options.timeout' => 1,
        ]);

        $session = $this->pendingSession();
        Http::fake(['sandbox.sslcommerz.com/validator/*' => Http::response(['status' => 'VALIDATED', 'tran_id' => $session->tran_id, 'amount' => '600.00', 'currency_type' => 'BDT'], 200)]);

        $this->call('POST', route('payments.sslcommerz.success'), $this->validCallbackPayload($session))
            ->assertRedirect('http://localhost:5173/dashboard?payment=success&session='.$session->id);

        $this->assertSame('paid', $session->refresh()->payment_status);
        $this->assertSame(1, $this->mentor->fresh()->notifications()->count());
    }

    public function test_fail_and_cancel_callbacks_close_pending_session(): void
    {
        $session = $this->pendingSession();
        $this->call('POST', route('payments.sslcommerz.fail'), ['tran_id' => $session->tran_id])
            ->assertRedirect('http://localhost:5173/dashboard?payment=failed&session='.$session->id);
        $this->assertSame('failed', $session->refresh()->payment_status);

        $second = $this->pendingSession();
        $this->call('POST', route('payments.sslcommerz.cancel'), ['tran_id' => $second->tran_id])
            ->assertRedirect('http://localhost:5173/dashboard?payment=cancelled&session='.$second->id);
        $this->assertSame('cancelled', $second->refresh()->payment_status);
    }

    public function test_third_party_cannot_view_session(): void
    {
        $session = $this->pendingSession();
        $outsider = User::factory()->student()->create();

        $this->actingAs($outsider)->getJson("/api/v1/sessions/{$session->id}")->assertForbidden();
        $this->actingAs($this->student)->getJson("/api/v1/sessions/{$session->id}")->assertOk();
        $this->actingAs($this->mentor)->getJson("/api/v1/sessions/{$session->id}")->assertOk();
    }

    public function test_unreachable_gateway_returns_friendly_503(): void
    {
        Http::fake(fn () => throw new ConnectionException('cURL error 28: timeout'));
        $session = $this->acceptedSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])
            ->assertStatus(503)
            ->assertJsonPath('message', 'Payment gateway is unreachable right now. Please check your connection and try again.');
    }

    public function test_gateway_rejection_surfaces_reason(): void
    {
        Http::fake([
            'sandbox.sslcommerz.com/gwprocess/*' => Http::response(['status' => 'FAILED', 'failed_reason' => 'Invalid store id'], 200),
        ]);
        $session = $this->acceptedSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])
            ->assertStatus(502)
            ->assertJsonPath('message', 'Payment gateway rejected the request. (Invalid store id)');
    }

    public function test_booking_stores_optional_student_note_for_the_mentor(): void
    {
        $response = $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", [
                'topic' => 'Laravel',
                'duration_minutes' => 60,
                'student_note' => '  I am preparing for an exam next week — queues please.  ',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.student_note', 'I am preparing for an exam next week — queues please.');

        $this->assertDatabaseHas('mentorship_sessions', ['student_id' => $this->student->id, 'student_note' => 'I am preparing for an exam next week — queues please.']);
    }

    public function test_booking_without_note_stores_null_and_rejects_overlong_note(): void
    {
        $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 30])
            ->assertCreated()
            ->assertJsonPath('data.student_note', null);

        $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 30, 'student_note' => str_repeat('a', 1001)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('student_note');
    }

    private function acceptedSession(): Session
    {
        return Session::create([
            'title' => 'Laravel',
            'mentor_id' => $this->mentor->id,
            'student_id' => $this->student->id,
            'scheduled_at' => now(),
            'duration_minutes' => 30,
            'status' => 'scheduled',
            'price' => 200,
            'payment_status' => 'pending',
        ]);
    }

    public function test_prune_command_cancels_abandoned_pending_sessions(): void
    {
        $old = $this->pendingSession();
        $old->forceFill(['created_at' => now()->subDays(2)])->saveQuietly();
        $fresh = $this->pendingSession();

        Artisan::call('sessions:prune-pending-payments', ['--hours' => 24]);

        $this->assertSame('cancelled', $old->refresh()->payment_status);
        $this->assertSame('cancelled', $old->status);
        $this->assertSame('pending', $fresh->refresh()->payment_status);
    }

    private function pendingSession(): Session
    {
        return Session::create([
            'title' => 'Laravel',
            'mentor_id' => $this->mentor->id,
            'student_id' => $this->student->id,
            'scheduled_at' => now(),
            'duration_minutes' => 90,
            'status' => 'scheduled',
            'price' => 600,
            'payment_status' => 'pending',
            'tran_id' => 'MC-TEST-'.uniqid(),
        ]);
    }

    /** @return array<string, string> */
    private function validCallbackPayload(Session $session): array
    {
        return [
            'tran_id' => $session->tran_id,
            'val_id' => 'VAL123',
            'status' => 'VALID',
            'amount' => '600.00',
            'verify_sign' => md5(self::STORE_PASSWORD.'VAL123'),
        ];
    }
}
