<?php

namespace Tests\Feature\Mentors;

use App\Models\Achievement;
use App\Models\MentorProfile;
use App\Models\Session;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MentorFiltersTest extends TestCase
{
    use RefreshDatabase;

    private function makeListedMentor(array $userOverrides = [], array $profileOverrides = []): User
    {
        $mentor = User::factory()->mentor()->create($userOverrides);

        $profile = MentorProfile::factory()->create([
            ...[
                'user_id' => $mentor->id,
                'is_verified' => true,
                'headline' => 'Mentor headline',
                'expertise' => ['Higher Math'],
                'hourly_rate' => 500,
                'rating_cache' => 4.5,
                'education_history' => [
                    ['level' => 'ssc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2012],
                    ['level' => 'hsc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2014],
                ],
            ],
            ...$profileOverrides,
        ]);

        Achievement::create([
            'mentor_profile_id' => $profile->id,
            'title' => 'Top Mentor',
            'description' => 'Award',
        ]);
        $profile->recomputeCompletion();

        $this->assertSame(100, $profile->fresh()->completion_percent);

        return $mentor;
    }

    /** @return list<string> */
    private function listedNames(string $query = ''): array
    {
        return collect($this->getJson("/api/v1/mentors?{$query}")->assertOk()->json('data'))
            ->pluck('name')
            ->all();
    }

    public function test_sort_by_price_ascending_and_descending(): void
    {
        $this->makeListedMentor(['name' => 'Cheap Mentor'], ['hourly_rate' => 300]);
        $this->makeListedMentor(['name' => 'Pricey Mentor'], ['hourly_rate' => 900]);
        $this->makeListedMentor(['name' => 'Middle Mentor'], ['hourly_rate' => 600]);

        $this->assertSame(
            ['Cheap Mentor', 'Middle Mentor', 'Pricey Mentor'],
            $this->listedNames('sort=price_asc')
        );
        $this->assertSame(
            ['Pricey Mentor', 'Middle Mentor', 'Cheap Mentor'],
            $this->listedNames('sort=price_desc')
        );
    }

    public function test_online_mentors_rank_first_regardless_of_sort(): void
    {
        $this->makeListedMentor(
            ['name' => 'Offline Cheap', 'last_seen_at' => now()->subHour(), 'created_at' => now()->subMinutes(10)],
            ['hourly_rate' => 300]
        );
        $this->makeListedMentor(
            ['name' => 'Online Pricey', 'last_seen_at' => now()],
            ['hourly_rate' => 900]
        );
        $this->makeListedMentor(
            ['name' => 'Offline Middle', 'last_seen_at' => null, 'created_at' => now()->subMinutes(20)],
            ['hourly_rate' => 600]
        );

        // Default sort: the only online mentor leads; offline follow newest-first.
        $this->assertSame(
            ['Online Pricey', 'Offline Cheap', 'Offline Middle'],
            $this->listedNames()
        );
        // Price sorts still apply within each group, but online stays first.
        $this->assertSame(
            ['Online Pricey', 'Offline Cheap', 'Offline Middle'],
            $this->listedNames('sort=price_asc')
        );
        $this->assertSame(
            ['Online Pricey', 'Offline Middle', 'Offline Cheap'],
            $this->listedNames('sort=price_desc')
        );
    }

    public function test_filters_by_topic_institution_price_rating_and_online_status(): void
    {
        $this->makeListedMentor(
            ['name' => 'Online Math', 'last_seen_at' => now()],
            ['expertise' => ['Higher Math'], 'hourly_rate' => 400, 'rating_cache' => 4.8]
        );
        $offline = $this->makeListedMentor(
            ['name' => 'Offline English', 'last_seen_at' => now()->subHour()],
            [
                'expertise' => ['IELTS English'], 'hourly_rate' => 800, 'rating_cache' => 3.9,
                'education_history' => [
                    ['level' => 'ssc', 'institution' => 'Chattogram College', 'result' => 'GPA 5.00', 'passing_year' => 2012],
                    ['level' => 'hsc', 'institution' => 'Chattogram College', 'result' => 'GPA 5.00', 'passing_year' => 2014],
                ],
            ]
        );

        $this->assertSame(['Offline English'], $this->listedNames('topic=IELTS'));
        $this->assertSame(['Offline English'], $this->listedNames('institution=Chattogram'));
        $this->assertSame(['Online Math'], $this->listedNames('min_price=200&max_price=500'));
        $this->assertSame(['Online Math'], $this->listedNames('min_rating=4.5'));
        $this->assertSame(['Online Math'], $this->listedNames('status=online'));
        $this->assertSame(['Offline English'], $this->listedNames('status=offline'));
        // Search matches topic words too, not just names.
        $this->assertSame(['Offline English'], $this->listedNames('search=IELTS'));
    }

    public function test_meta_returns_db_topics_institutions_and_price_bounds(): void
    {
        $this->makeListedMentor([], ['expertise' => ['Physics'], 'hourly_rate' => 450]);

        $this->getJson('/api/v1/mentors/meta')
            ->assertOk()
            ->assertJsonPath('data.topics.0', 'Physics')
            ->assertJsonPath('data.institutions.0', 'Dhaka College')
            ->assertJsonPath('data.price_bounds.min', 450);
    }

    public function test_meta_returns_top_10_skills_by_frequency_among_listed_mentors_only(): void
    {
        $this->makeListedMentor([], ['expertise' => ['Laravel', 'PHP', 'MySQL']]);
        $this->makeListedMentor([], ['expertise' => ['laravel', 'PHP']]);
        $this->makeListedMentor([], ['expertise' => ['PHP', 'React']]);
        $this->makeListedMentor([], ['expertise' => [
            'Skill01', 'Skill02', 'Skill03', 'Skill04', 'Skill05', 'Skill06',
            'Skill07', 'Skill08', 'Skill09', 'Skill10', 'Skill11', 'Skill12',
        ]]);

        // Unverified mentor: excluded from meta even though the profile is complete.
        $unverified = User::factory()->mentor()->create();
        MentorProfile::factory()->create([
            'user_id' => $unverified->id,
            'is_verified' => false,
            'headline' => 'Hidden mentor',
            'expertise' => ['Laravel', 'HiddenSkill'],
            'hourly_rate' => 500,
            'education_history' => [
                ['level' => 'ssc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2012],
                ['level' => 'hsc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2014],
            ],
        ]);

        $topSkills = $this->getJson('/api/v1/mentors/meta')->assertOk()->json('data.top_skills');

        $this->assertCount(10, $topSkills);
        $this->assertSame('PHP', $topSkills[0]['skill']);
        $this->assertSame(3, $topSkills[0]['count']);
        $this->assertSame('laravel', strtolower($topSkills[1]['skill']));
        $this->assertSame(2, $topSkills[1]['count']);
        $this->assertFalse(
            collect($topSkills)->contains('skill', 'HiddenSkill'),
            'Unverified mentors must not contribute to top skills.'
        );
    }

    public function test_students_taught_counts_distinct_students_in_completed_sessions_only(): void
    {
        $mentor = $this->makeListedMentor();
        $studentA = User::factory()->student()->create();
        $studentB = User::factory()->student()->create();
        $studentC = User::factory()->student()->create();

        foreach ([
            [$studentA, 'completed'], [$studentA, 'completed'], [$studentB, 'completed'], [$studentC, 'scheduled'],
        ] as [$student, $status]) {
            Session::create([
                'title' => 'S', 'mentor_id' => $mentor->id, 'student_id' => $student->id,
                'scheduled_at' => now(), 'duration_minutes' => 30, 'status' => $status, 'price' => 250,
            ]);
        }

        $response = $this->getJson('/api/v1/mentors')->assertOk();
        $row = collect($response->json('data'))->firstWhere('id', $mentor->id);
        $this->assertSame(2, $row['students_taught']);

        $profile = $this->getJson("/api/v1/mentors/{$mentor->id}")->assertOk();
        $this->assertSame(2, $profile->json('data.students_taught'));
    }
}
