<?php

namespace Tests\Feature;

use App\Events\SessionVideoMessage;
use App\Models\Session;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class VideoCallTest extends TestCase
{
    use RefreshDatabase;

    private User $mentor;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.agora.app_id' => str_repeat('a', 32), 'services.agora.app_certificate' => str_repeat('b', 32)]);

        $this->mentor = User::factory()->mentor()->create();
        $this->student = User::factory()->student()->create();
    }

    private function paidSession(array $attributes = []): Session
    {
        return Session::factory()->create([
            'mentor_id' => $this->mentor->id,
            'student_id' => $this->student->id,
            'status' => 'live',
            'payment_status' => 'paid',
            ...$attributes,
        ]);
    }

    public function test_unpaid_session_cannot_get_video_token(): void
    {
        $session = $this->paidSession(['payment_status' => 'pending']);

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/token")
            ->assertForbidden();
    }

    public function test_non_participant_cannot_get_video_token(): void
    {
        $session = $this->paidSession();
        $outsider = User::factory()->student()->create();

        $this->actingAs($outsider)
            ->postJson("/api/v1/sessions/{$session->id}/video/token")
            ->assertForbidden();
    }

    public function test_paid_participants_get_publisher_tokens_for_the_session_channel(): void
    {
        $session = $this->paidSession();

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/video/token")
            ->assertOk()
            ->assertJsonPath('data.channel', 'mentorchai-session-'.$session->id)
            ->assertJsonPath('data.uid', $this->mentor->id)
            ->assertJsonPath('data.is_mentor', true)
            ->assertJsonPath('data.token', fn (string $token): bool => str_starts_with($token, '007'));

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/token")
            ->assertOk()
            ->assertJsonPath('data.uid', $this->student->id)
            ->assertJsonPath('data.is_mentor', false);
    }

    public function test_session_completes_only_after_both_sides_leave(): void
    {
        Event::fake();
        $session = $this->paidSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/leave")
            ->assertOk()
            ->assertJsonPath('completed', false)
            ->assertJsonPath('data.status', 'live');

        $this->assertNotNull($session->fresh()->student_left_at);
        $this->assertNull($session->fresh()->mentor_left_at);

        // Idempotent: leaving again changes nothing.
        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/leave")
            ->assertOk()
            ->assertJsonPath('data.status', 'live');

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/video/leave")
            ->assertOk()
            ->assertJsonPath('completed', true)
            ->assertJsonPath('data.status', 'completed');
    }

    public function test_end_request_is_recorded_once_and_broadcast(): void
    {
        Event::fake();
        $session = $this->paidSession();

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/video/end")
            ->assertOk()
            ->assertJsonPath('data.video_end_requested_by', $this->mentor->id)
            ->assertJsonPath('data.status', 'live');

        // First requester wins; the session stays live until both leave.
        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/end")
            ->assertOk()
            ->assertJsonPath('data.video_end_requested_by', $this->mentor->id);
    }

    public function test_student_can_review_after_leaving_call_but_not_before(): void
    {
        Event::fake();
        $session = $this->paidSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/reviews", ['rating' => 5, 'comment' => 'Great!'])
            ->assertUnprocessable();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/leave")
            ->assertOk();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/reviews", ['rating' => 5, 'comment' => 'Great!'])
            ->assertCreated()
            ->assertJsonPath('data.rating', 5);
    }

    public function test_video_chat_message_is_stored_and_broadcast(): void
    {
        Event::fake();
        $session = $this->paidSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/messages", ['body' => 'Hello mentor'])
            ->assertCreated()
            ->assertJsonPath('data.body', 'Hello mentor')
            ->assertJsonPath('data.user_id', $this->student->id);

        Event::assertDispatched(SessionVideoMessage::class);

        $this->actingAs($this->mentor)
            ->getJson("/api/v1/sessions/{$session->id}/video/messages")
            ->assertOk()
            ->assertJsonPath('data.0.body', 'Hello mentor');
    }

    public function test_completed_session_cannot_be_moved_back_to_live(): void
    {
        $session = $this->paidSession(['status' => 'completed']);

        $this->actingAs($this->student)
            ->patchJson("/api/v1/sessions/{$session->id}/status", ['status' => 'live'])
            ->assertStatus(409);

        $this->assertSame('completed', $session->fresh()->status);
    }

    public function test_mentor_respond_notifies_student_even_when_broadcasting_fails(): void
    {
        config([
            'broadcasting.default' => 'reverb',
            'broadcasting.connections.reverb.options.host' => '127.0.0.1',
            'broadcasting.connections.reverb.options.port' => 9,
            'broadcasting.connections.reverb.options.timeout' => 1,
        ]);

        $session = $this->paidSession(['status' => 'pending_approval', 'payment_status' => 'pending']);

        $this->actingAs($this->mentor)
            ->postJson("/api/v1/sessions/{$session->id}/respond", ['action' => 'accept'])
            ->assertOk()
            ->assertJsonPath('data.status', 'scheduled');

        $this->assertSame(1, $this->student->fresh()->notifications()->count());
    }

    public function test_left_participant_cannot_rejoin(): void
    {
        Event::fake();
        $session = $this->paidSession();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/leave")
            ->assertOk();

        $this->actingAs($this->student)
            ->postJson("/api/v1/sessions/{$session->id}/video/token")
            ->assertStatus(409);
    }
}
