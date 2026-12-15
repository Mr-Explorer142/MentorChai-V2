<?php

namespace Tests\Feature;

use App\Models\Achievement;
use App\Models\MentorProfile;
use App\Models\Session;
use App\Models\User;
use App\Notifications\SessionAcceptedNotification;
use App\Notifications\SessionPaidNotification;
use App\Notifications\SessionRejectedNotification;
use App\Notifications\SessionRequestedNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class NotificationFlowTest extends TestCase
{
    use RefreshDatabase;

    private User $mentor;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.sslcommerz.store_id' => 'teststore', 'services.sslcommerz.store_password' => 'test_store_password', 'services.sslcommerz.testmode' => true]);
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
    }

    private function requestedSession(): Session
    {
        return Session::create([
            'title' => 'Laravel',
            'mentor_id' => $this->mentor->id,
            'student_id' => $this->student->id,
            'scheduled_at' => now(),
            'duration_minutes' => 60,
            'status' => 'pending_approval',
            'price' => 400,
            'payment_status' => 'pending',
        ]);
    }

    public function test_booking_notifies_mentor_and_starts_pending_approval(): void
    {
        Notification::fake();

        $this->actingAs($this->student)
            ->postJson("/api/v1/mentors/{$this->mentor->id}/book", ['topic' => 'Laravel', 'duration_minutes' => 60])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending_approval');

        Notification::assertSentTo($this->mentor, SessionRequestedNotification::class);
        Notification::assertNothingSentTo($this->student);
    }

    public function test_mentor_can_accept_and_student_is_notified(): void
    {
        Notification::fake();
        $session = $this->requestedSession();

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'accept'])
            ->assertOk()
            ->assertJsonPath('data.status', 'scheduled');

        Notification::assertSentTo($this->student, SessionAcceptedNotification::class);

        // A second response is a conflict, not a silent overwrite.
        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'reject'])
            ->assertStatus(409);
        $this->assertSame('scheduled', $session->refresh()->status);
    }

    public function test_mentor_can_reject_and_student_cannot_pay(): void
    {
        Notification::fake();
        $session = $this->requestedSession();

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'reject'])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');

        Notification::assertSentTo($this->student, SessionRejectedNotification::class);

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])
            ->assertStatus(422);
    }

    public function test_only_mentor_can_respond_and_only_student_can_pay_before_acceptance_is_blocked(): void
    {
        $session = $this->requestedSession();
        $outsider = User::factory()->student()->create();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'accept'])
            ->assertForbidden();

        $this->actingAs($outsider)
            ->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'accept'])
            ->assertForbidden();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])
            ->assertStatus(422);

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])
            ->assertForbidden();
    }

    public function test_successful_sslcommerz_payment_notifies_mentor_exactly_once(): void
    {
        Notification::fake();
        $session = $this->requestedSession();
        $session->update(['status' => 'scheduled', 'tran_id' => 'MC-TEST-ONCE']);

        Http::fake([
            'sandbox.sslcommerz.com/validator/*' => Http::response(['status' => 'VALID', 'tran_id' => 'MC-TEST-ONCE', 'amount' => '400.00'], 200),
        ]);

        $payload = ['tran_id' => 'MC-TEST-ONCE', 'val_id' => 'VAL-ONCE', 'status' => 'VALID', 'amount' => '400.00'];

        $this->call('POST', route('payments.sslcommerz.success'), $payload)->assertRedirect();
        $this->call('POST', route('payments.sslcommerz.ipn'), $payload)->assertOk();
        $this->call('POST', route('payments.sslcommerz.success'), $payload)->assertRedirect();

        $this->assertSame('paid', $session->refresh()->payment_status);
        Notification::assertSentToTimes($this->mentor, SessionPaidNotification::class, 1);
    }

    public function test_notifications_are_scoped_to_their_owner_and_can_be_marked_read(): void
    {
        $session = $this->requestedSession();
        $this->mentor->notify(new SessionRequestedNotification($session));
        $this->student->notify(new SessionAcceptedNotification($session));
        $this->student->notify(new SessionRejectedNotification($session));

        $this->actingAs($this->mentor)
            ->getJson('/api/v1/notifications')
            ->assertOk()
            ->assertJsonPath('unread_count', 1)
            ->assertJsonPath('data.0.type', 'session_requested');

        $notificationId = $this->mentor->notifications()->first()->id;

        // The student cannot touch the mentor's notification.
        $this->actingAs($this->student)
            ->patchJson("/api/v1/notifications/{$notificationId}/read")
            ->assertNotFound();

        $this->actingAs($this->mentor)
            ->patchJson("/api/v1/notifications/{$notificationId}/read")
            ->assertOk()
            ->assertJsonPath('data.read_at', fn ($value) => $value !== null);

        $this->actingAs($this->mentor)
            ->getJson('/api/v1/notifications/unread-count')
            ->assertOk()
            ->assertJsonPath('data.unread_count', 0);

        $this->assertCount(2, $this->student->fresh()->unreadNotifications);
    }

    public function test_broadcasting_auth_accepts_sanctum_token_for_own_private_channel(): void
    {
        // phpunit.xml pins the null broadcaster (whose auth stub is
        // empty); use the real reverb driver for signature generation.
        // Channels were registered on the null instance at bootstrap, so
        // re-register this pattern on the reverb connection.
        config(['broadcasting.default' => 'reverb']);
        Broadcast::connection('reverb')->channel('App.Models.User.{id}', function ($user, $id) {
            return (string) $user->id === (string) $id;
        }, ['guards' => ['sanctum']]);

        // Broadcast auth replies with a Pusher-style {auth} payload.
        $response = $this->actingAs($this->student, 'sanctum')
            ->post('/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => 'private-App.Models.User.'.$this->student->id,
            ])
            ->assertOk();

        $this->assertStringContainsString('"auth"', $response->getContent());

        $this->actingAs($this->student, 'sanctum')
            ->post('/broadcasting/auth', [
                'socket_id' => '1234.5678',
                'channel_name' => 'private-App.Models.User.'.$this->mentor->id,
            ])
            ->assertForbidden();
    }

    public function test_guest_cannot_access_notifications_or_respond_or_pay(): void
    {
        $session = $this->requestedSession();

        $this->getJson('/api/v1/notifications')->assertUnauthorized();
        $this->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'accept'])->assertUnauthorized();
        $this->postJson("/api/v1/sessions/{$session->id}/pay", ['gateway' => 'sslcommerz'])->assertUnauthorized();
    }
}
