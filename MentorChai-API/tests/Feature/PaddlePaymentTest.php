<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\MentorProfile;
use App\Models\Session;
use App\Models\User;
use App\Notifications\SessionPaidNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class PaddlePaymentTest extends TestCase
{
    use RefreshDatabase;

    private User $mentor;

    private User $student;

    private const WEBHOOK_SECRET = 'test_webhook_secret';

    private const TRANSACTION_ID = 'txn_test123';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.paddle.api_key' => 'pdl_sdbx_apikey_test',
            'services.paddle.webhook_secret' => self::WEBHOOK_SECRET,
            'services.paddle.environment' => 'sandbox',
            'services.paddle.currency' => 'USD',
            'services.paddle.fallback_bdt_usd_rate' => null,
            'services.paddle.exchange_rate_url' => 'https://api.frankfurter.dev/v2/rate/bdt/usd',
        ]);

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
    }

    private function fakeFrankfurterOk(): void
    {
        Http::fake([
            'api.frankfurter.dev/*' => Http::response([
                'date' => '2026-12-15',
                'base' => 'BDT',
                'quote' => 'USD',
                'rate' => 0.008,
            ], 200),
        ]);
    }

    private function fakePaddleCreate(): void
    {
        Http::fake([
            'sandbox-api.paddle.com/transactions' => Http::response([
                'data' => ['id' => self::TRANSACTION_ID, 'status' => 'draft'],
            ], 201),
        ]);
    }

    private function fakePaddleFetch(array $overrides = []): void
    {
        $session = $overrides['session'] ?? null;
        $data = array_merge([
            'id' => self::TRANSACTION_ID,
            'status' => 'paid',
            'currency_code' => 'USD',
            'custom_data' => ['session_id' => $session?->id ?? 0],
            'details' => ['totals' => ['total' => '480', 'subtotal' => '480']],
        ], $overrides['data'] ?? []);

        Http::fake([
            'sandbox-api.paddle.com/transactions/'.self::TRANSACTION_ID => Http::response(['data' => $data], 200),
        ]);
    }

    private function acceptedSession(int $duration = 90): Session
    {
        $session = Session::create([
            'title' => 'Laravel',
            'mentor_id' => $this->mentor->id,
            'student_id' => $this->student->id,
            'scheduled_at' => now(),
            'duration_minutes' => $duration,
            'status' => 'scheduled',
            'price' => round(400 * ($duration / 60), 2),
            'payment_status' => 'pending',
        ]);

        return $session;
    }

    public function test_paddle_pay_converts_bdt_price_with_live_frankfurter_rate(): void
    {
        $this->fakeFrankfurterOk();
        $this->fakePaddleCreate();
        $session = $this->acceptedSession(90);

        $response = $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'paddle']);

        // ৳600 × 0.008 = $4.80 → 480 cents
        $response->assertOk()
            ->assertJsonPath('gateway', 'paddle')
            ->assertJsonPath('data.price', 600)
            ->assertJsonPath('data.payment_gateway', 'paddle')
            ->assertJsonPath('data.payment_status', 'pending')
            ->assertJsonPath('transaction_id', self::TRANSACTION_ID)
            ->assertJsonPath('paddle_amount_cents', 480)
            ->assertJsonPath('exchange_rate', 0.008)
            ->assertJsonPath('exchange_rate_date', '2026-12-15');

        $this->assertDatabaseHas('mentorship_sessions', [
            'mentor_id' => $this->mentor->id,
            'student_id' => $this->student->id,
            'payment_gateway' => 'paddle',
            'paddle_transaction_id' => self::TRANSACTION_ID,
            'paddle_amount_cents' => 480,
        ]);

        Http::assertSent(fn ($request) => str_contains($request->url(), 'api.frankfurter.dev/v2/rate/bdt/usd'));
        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'sandbox-api.paddle.com/transactions')
                && $request['items'][0]['price']['unit_price'] === ['amount' => '480', 'currency_code' => 'USD']
                && isset($request['custom_data']['session_id']);
        });
    }

    public function test_exchange_rate_endpoint_returns_cached_frankfurter_rate(): void
    {
        $this->fakeFrankfurterOk();

        $this->getJson('/api/v1/payments/paddle/exchange-rate')
            ->assertOk()
            ->assertJsonPath('data.base', 'BDT')
            ->assertJsonPath('data.quote', 'USD')
            ->assertJsonPath('data.rate', 0.008)
            ->assertJsonPath('data.source', 'frankfurter.dev');

        $this->getJson('/api/v1/payments/paddle/exchange-rate')->assertOk();

        $frankfurterCalls = Http::recorded()
            ->filter(fn ($pair) => str_contains($pair[0]->url(), 'frankfurter.dev'))
            ->count();
        $this->assertSame(1, $frankfurterCalls, 'Second rate request should be served from cache.');
    }

    public function test_paddle_booking_uses_last_good_cached_rate_when_frankfurter_is_down(): void
    {
        Cache::flush();
        Cache::forever('paddle.bdt-usd.rate.last-good', ['rate' => 0.01, 'date' => '2026-12-14', 'source' => 'frankfurter.dev']);

        Http::fake([
            'api.frankfurter.dev/*' => Http::response(['message' => 'down'], 500),
        ]);
        $this->fakePaddleCreate();

        $session = $this->acceptedSession(60);

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'paddle'])
            ->assertOk()
            ->assertJsonPath('paddle_amount_cents', 400); // ৳400 × 0.01 = $4.00
    }

    public function test_paddle_booking_fails_clearly_when_no_rate_is_available(): void
    {
        Cache::flush();
        Http::fake([
            'api.frankfurter.dev/*' => Http::response(['message' => 'down'], 500),
        ]);

        $session = $this->acceptedSession(60);

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'paddle'])
            ->assertStatus(503)
            ->assertJsonPath('message', 'Currency conversion is unavailable right now — please pay with SSLCommerz instead.');

        $this->assertSame('pending', $session->refresh()->payment_status);
        $this->assertNull($session->paddle_transaction_id);
    }

    public function test_paddle_booking_returns_503_when_not_configured(): void
    {
        config(['services.paddle.api_key' => null]);

        $session = $this->acceptedSession(60);

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'paddle'])
            ->assertStatus(503);

        $this->assertSame('pending', $session->refresh()->payment_status);
    }

    public function test_verify_on_return_marks_paid_once_and_is_idempotent(): void
    {
        $session = $this->pendingPaddleSession();
        $this->fakePaddleFetch(['session' => $session]);

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ]);

        $response->assertOk()->assertJsonPath('data.payment_status', 'paid');
        $this->assertNotNull($session->refresh()->paid_at);

        $this->actingAs($this->student)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ])
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'paid');
    }

    public function test_verify_paid_notifies_mentor_exactly_once_even_with_webhook_replay(): void
    {
        Notification::fake();
        $session = $this->pendingPaddleSession();
        $this->fakePaddleFetch(['session' => $session]);

        $this->actingAs($this->student)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ])
            ->assertOk();
        $this->actingAs($this->student)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ])
            ->assertOk();
        $this->signedWebhook($session, total: '480')->assertOk();

        Notification::assertSentToTimes($this->mentor, SessionPaidNotification::class, 1);
    }

    public function test_verify_rejects_amount_mismatch_and_other_students(): void
    {
        $session = $this->pendingPaddleSession();
        $this->fakePaddleFetch([
            'session' => $session,
            'data' => ['details' => ['totals' => ['total' => '479', 'subtotal' => '479']]],
        ]);

        $this->actingAs($this->student)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ])
            ->assertStatus(422);

        $this->assertSame('pending', $session->refresh()->payment_status);

        $outsider = User::factory()->student()->create();
        $this->actingAs($outsider)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ])
            ->assertStatus(404);
    }

    public function test_valid_transaction_paid_webhook_marks_paid(): void
    {
        $session = $this->pendingPaddleSession();

        $this->signedWebhook($session, total: '480')->assertOk();

        $this->assertSame('paid', $session->refresh()->payment_status);
        $this->assertNotNull($session->paid_at);
    }

    public function test_verify_accepts_completed_transaction_status(): void
    {
        // Real Paddle transactions spend <1s in `paid` and settle as
        // `completed`; by the time checkout returns and we fetch, the
        // status is `completed` (observed in production logs).
        Notification::fake();
        $session = $this->pendingPaddleSession();
        $this->fakePaddleFetch(['session' => $session, 'data' => ['status' => 'completed']]);

        $this->actingAs($this->student)
            ->postJson('/api/v1/payments/paddle/verify', [
                'session_id' => $session->id,
                'transaction_id' => self::TRANSACTION_ID,
            ])
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'paid');

        Notification::assertSentToTimes($this->mentor, SessionPaidNotification::class, 1);
    }

    public function test_verify_rejects_unpaid_transaction_statuses(): void
    {
        $session = $this->pendingPaddleSession();
        foreach (['ready', 'billed', 'past_due'] as $status) {
            $this->fakePaddleFetch(['session' => $session, 'data' => ['status' => $status]]);

            $this->actingAs($this->student)
                ->postJson('/api/v1/payments/paddle/verify', [
                    'session_id' => $session->id,
                    'transaction_id' => self::TRANSACTION_ID,
                ])
                ->assertStatus(422);

            $this->assertSame('pending', $session->refresh()->payment_status, "status {$status} must not mark paid");
        }
    }

    public function test_transaction_completed_webhook_marks_paid(): void
    {
        $session = $this->pendingPaddleSession();

        $this->signedWebhook($session, total: '480', eventType: 'transaction.completed', status: 'completed')->assertOk();

        $this->assertSame('paid', $session->refresh()->payment_status);
    }

    public function test_webhook_rejects_bad_signature_stale_timestamp_and_amount_mismatch(): void
    {
        $session = $this->pendingPaddleSession();

        $this->signedWebhook($session, total: '480', secret: 'wrong-secret')->assertStatus(400);
        $this->assertSame('pending', $session->refresh()->payment_status);

        $this->signedWebhook($session, total: '480', timestamp: now()->subMinutes(10)->timestamp)->assertStatus(400);
        $this->assertSame('pending', $session->refresh()->payment_status);

        $this->signedWebhook($session, total: '100')->assertOk();
        $this->assertSame('pending', $session->refresh()->payment_status);
    }

    private function signedWebhook(Session $session, string $total, string $secret = self::WEBHOOK_SECRET, ?int $timestamp = null, string $eventType = 'transaction.paid', string $status = 'paid'): TestResponse
    {
        $timestamp ??= now()->timestamp;

        $body = json_encode([
            'event_type' => $eventType,
            'data' => [
                'id' => self::TRANSACTION_ID,
                'status' => $status,
                'currency_code' => 'USD',
                'custom_data' => ['session_id' => $session->id],
                'details' => ['totals' => ['total' => $total, 'subtotal' => $total]],
            ],
        ]);

        $signature = 'ts='.$timestamp.';v1='.hash_hmac('sha256', $timestamp.'.'.$body, $secret);

        return $this->call('POST', route('payments.paddle.webhook'), [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_PADDLE_SIGNATURE' => $signature,
        ], $body);
    }

    private function pendingPaddleSession(): Session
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
            'payment_gateway' => 'paddle',
            'paddle_transaction_id' => self::TRANSACTION_ID,
            'paddle_amount_cents' => 480,
            'exchange_rate' => 0.008,
            'exchange_rate_date' => '2026-12-15',
        ]);
    }
}
