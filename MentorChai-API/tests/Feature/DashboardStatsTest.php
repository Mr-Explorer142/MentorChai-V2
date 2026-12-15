<?php

namespace Tests\Feature;

use App\Models\Session;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardStatsTest extends TestCase
{
    use RefreshDatabase;

    public function test_stats_include_pending_cancelled_and_money_cards_for_both_roles(): void
    {
        $mentor = User::factory()->mentor()->create();
        $student = User::factory()->student()->create();
        $otherMentor = User::factory()->mentor()->create();

        $make = fn (array $attrs) => Session::create(array_merge([
            'title' => 'Laravel',
            'mentor_id' => $mentor->id,
            'student_id' => $student->id,
            'scheduled_at' => now(),
            'duration_minutes' => 60,
            'price' => 400,
        ], $attrs));

        // Completed + paid (money population).
        $make(['status' => 'completed', 'payment_status' => 'paid', 'price' => 400]);
        $make(['status' => 'completed', 'payment_status' => 'paid', 'price' => 900]);
        // Unpaid completed must not count toward money.
        $make(['status' => 'completed', 'payment_status' => 'pending', 'price' => 5000]);
        // Pending population.
        $make(['status' => 'pending_approval', 'payment_status' => 'pending']);
        $make(['status' => 'scheduled', 'payment_status' => 'paid']);
        // Cancelled population (cancelled + rejected).
        $make(['status' => 'cancelled', 'payment_status' => 'cancelled']);
        $make(['status' => 'rejected', 'payment_status' => 'pending']);
        // Another mentor's session must not leak in.
        $make(['mentor_id' => $otherMentor->id, 'status' => 'completed', 'payment_status' => 'paid', 'price' => 9999]);

        // Mentor: only his own sessions. Student: also sees the session
        // booked with the other mentor (9999, completed+paid).
        $expectations = [
            $mentor->id => [
                'completed_sessions' => 2,
                'pending_sessions' => 2,
                'cancelled_sessions' => 2,
                'money' => 1300,
                'highest_amount' => 900,
                'average_amount' => 650,
            ],
            $student->id => [
                'completed_sessions' => 3,
                'pending_sessions' => 2,
                'cancelled_sessions' => 2,
                'money' => 11299,
                'highest_amount' => 9999,
                'average_amount' => 3766.33,
            ],
        ];

        foreach ([$mentor, $student] as $user) {
            $response = $this->actingAs($user)->getJson('/api/v1/auth/stats')->assertOk();
            foreach ($expectations[$user->id] as $key => $value) {
                $response->assertJsonPath("data.totals.{$key}", $value);
            }
        }
    }

    public function test_stats_money_cards_are_zero_without_completed_sessions(): void
    {
        $mentor = User::factory()->mentor()->create();

        $this->actingAs($mentor)
            ->getJson('/api/v1/auth/stats')
            ->assertOk()
            ->assertJsonPath('data.totals.money', 0)
            ->assertJsonPath('data.totals.highest_amount', 0)
            ->assertJsonPath('data.totals.average_amount', 0);
    }
}
