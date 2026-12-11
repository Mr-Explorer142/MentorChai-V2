<?php

namespace Tests\Feature\Auth;

use App\Events\SessionStatusUpdated;
use App\Models\Session;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_health_endpoint_returns_ok(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok');
    }

    public function test_student_can_register_and_get_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Test Student',
            'email' => 'student@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'student',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.role', 'student')
            ->assertJsonStructure(['data', 'token']);
    }

    public function test_mentor_register_creates_profile(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Test Mentor',
            'email' => 'mentor@example.com',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'mentor',
            'headline' => 'Laravel Expert',
            'expertise' => ['Laravel'],
            'hourly_rate' => 25,
        ])->assertCreated()->assertJsonPath('data.role', 'mentor');

        $this->assertDatabaseHas('mentor_profiles', ['headline' => 'Laravel Expert']);
    }

    public function test_register_validation_fails_without_strong_password(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => 'Weak',
            'email' => 'weak@example.com',
            'password' => 'short',
            'password_confirmation' => 'short',
            'role' => 'student',
        ])->assertUnprocessable();
    }

    public function test_login_with_correct_credentials_and_me_endpoint(): void
    {
        User::factory()->create([
            'email' => 'login@example.com',
            'password' => bcrypt('password123'),
            'role' => 'student',
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'login@example.com',
            'password' => 'password123',
        ]);

        $response->assertOk()->assertJsonStructure(['token']);

        $this->withHeader('Authorization', 'Bearer '.$response->json('token'))
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'login@example.com');
    }

    public function test_login_with_wrong_password_is_rejected(): void
    {
        User::factory()->create(['email' => 'login@example.com', 'password' => bcrypt('password123')]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'login@example.com',
            'password' => 'wrong-password',
        ])->assertUnprocessable();
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_logout_revokes_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->assertDatabaseMissing('personal_access_tokens', ['name' => 'test']);

        // Forget the cached guard user so the revoked token is re-checked.
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me')
            ->assertUnauthorized();
    }

    public function test_session_status_update_broadcasts_event(): void
    {
        Event::fake([SessionStatusUpdated::class]);

        $mentor = User::factory()->mentor()->create();
        $student = User::factory()->student()->create();
        $session = Session::create([
            'title' => 'Broadcast Test',
            'mentor_id' => $mentor->id,
            'student_id' => $student->id,
            'scheduled_at' => now()->addDay(),
            'duration_minutes' => 30,
            'status' => 'scheduled',
            'price' => 15,
        ]);

        $this->actingAs($mentor, 'sanctum')
            ->patchJson("/api/v1/sessions/{$session->id}/status", ['status' => 'live'])
            ->assertOk()
            ->assertJsonPath('data.status', 'live');

        Event::assertDispatched(SessionStatusUpdated::class);
    }

    public function test_mentors_listing_is_public_for_verified_complete_mentors(): void
    {
        $mentor = User::factory()->mentor()->create();
        $profile = $mentor->mentorProfile()->create([
            'headline' => 'React Mentor',
            'bio' => 'Experienced React mentor from Dhaka.',
            'expertise' => ['React'],
            'hourly_rate' => 600,
            'highest_education_level' => 'bachelor',
            'education_history' => [
                ['level' => 'ssc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2014],
                ['level' => 'hsc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2016],
            ],
            'preferred_working_hours_from' => '17:00',
            'preferred_working_hours_to' => '21:00',
            'occupation_type' => 'teacher',
            'occupation_detail' => 'Lecturer, Dhaka',
            'occupation_proof_path' => 'documents/occupation/proof.jpg',
            'nid_photo_path' => 'documents/nid/nid.jpg',
            'is_verified' => true,
        ]);
        $profile->achievements()->create(['title' => 'Top Mentor', 'description' => 'Award']);
        $profile->recomputeCompletion();

        $this->getJson('/api/v1/mentors')
            ->assertOk()
            ->assertJsonPath('data.0.role', 'mentor');
    }
}
