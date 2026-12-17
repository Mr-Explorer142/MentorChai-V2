<?php

namespace Tests\Feature\Profile;

use App\Models\Achievement;
use App\Models\MentorProfile;
use App\Models\Session;
use App\Models\User;
use App\Services\CloudinaryImageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Mockery;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    /** Tiny valid JPEG without requiring the GD extension (unavailable in this PHP build). */
    private function makeJpegUpload(string $name): UploadedFile
    {
        $base64 = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAAQABADAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAADH/2gAIAQMBAT8AHx//2Q==';
        $path = tempnam(sys_get_temp_dir(), 'upload').'.jpg';
        file_put_contents($path, base64_decode($base64));

        return new UploadedFile($path, $name, 'image/jpeg', null, true);
    }

    /** @return array<string, mixed> */
    private function completeProfileAttributes(array $overrides = []): array
    {
        return array_merge([
            'headline' => 'HSC Higher Math Mentor',
            'bio' => 'Experienced mentor from Dhaka.',
            'expertise' => ['Higher Math'],
            'hourly_rate' => 500,
            'highest_education_level' => 'masters',
            'education_history' => [
                ['level' => 'ssc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2013],
                ['level' => 'hsc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2015],
                ['level' => 'masters', 'institution' => 'University of Dhaka', 'result' => 'CGPA 3.90', 'passing_year' => 2021],
            ],
            'preferred_working_hours_from' => '17:00',
            'preferred_working_hours_to' => '21:00',
            'working_days' => ['Saturday', 'Monday'],
            'occupation_type' => 'teacher',
            'occupation_detail' => 'Lecturer, Dhaka',
            'occupation_proof_path' => 'documents/occupation/proof.jpg',
            'nid_photo_path' => 'documents/nid/nid.jpg',
        ], $overrides);
    }

    private function makeMentor(bool $verified, bool $complete, ?string $lastSeen = null): User
    {
        $mentor = User::factory()->mentor()->create([
            'last_seen_at' => $lastSeen ? now() : null,
        ]);

        $attributes = $complete
            ? $this->completeProfileAttributes()
            : ['headline' => 'New mentor', 'expertise' => ['Math'], 'hourly_rate' => 300];

        $profile = MentorProfile::create([
            ...$attributes,
            'user_id' => $mentor->id,
            'is_verified' => $verified,
        ]);

        if ($complete) {
            Achievement::create([
                'mentor_profile_id' => $profile->id,
                'title' => 'Top Teacher',
                'description' => 'Award',
            ]);
            $profile->recomputeCompletion();
            $profile->refresh();
        }

        return $mentor;
    }

    public function test_incomplete_mentor_is_hidden_from_listing_and_public_profile(): void
    {
        $mentor = $this->makeMentor(verified: true, complete: false);

        $this->getJson('/api/v1/mentors')
            ->assertOk()
            ->assertJsonPath('data', []);

        $this->getJson("/api/v1/mentors/{$mentor->id}")->assertNotFound();
        $this->getJson("/api/v1/mentors/{$mentor->id}/reviews")->assertNotFound();
    }

    public function test_complete_but_unverified_mentor_is_also_hidden(): void
    {
        $mentor = $this->makeMentor(verified: false, complete: true);

        $this->getJson('/api/v1/mentors')->assertJsonPath('data', []);
        $this->getJson("/api/v1/mentors/{$mentor->id}")->assertNotFound();
    }

    public function test_verified_complete_mentor_is_listed_with_badge_and_presence(): void
    {
        $mentor = $this->makeMentor(verified: true, complete: true, lastSeen: '!');
        $this->assertSame(100, $mentor->mentorProfile->fresh()->completion_percent);

        $this->getJson('/api/v1/mentors')
            ->assertOk()
            ->assertJsonPath('data.0.profile.is_verified', true)
            ->assertJsonPath('data.0.is_online', true);

        $this->getJson("/api/v1/mentors/{$mentor->id}")
            ->assertOk()
            ->assertJsonPath('data.profile.highest_education_level', 'masters')
            ->assertJsonStructure(['data' => ['profile' => ['achievements']]]);
    }

    public function test_owner_can_preview_own_incomplete_profile(): void
    {
        $mentor = $this->makeMentor(verified: false, complete: false);

        $this->actingAs($mentor, 'sanctum')
            ->getJson("/api/v1/mentors/{$mentor->id}")
            ->assertOk()
            ->assertJsonPath('data.profile.completion_percent', 30);
    }

    public function test_updating_mentor_profile_recalculates_completion(): void
    {
        Storage::fake('r2');

        $mentor = $this->makeMentor(verified: false, complete: false);

        $response = $this->actingAs($mentor, 'sanctum')
            ->patchJson('/api/v1/profile/mentor', $this->completeProfileAttributes())
            ->assertOk();

        // Document paths can't be patched in — only achievements, occupation proof and NID remain.
        $this->assertSame(70, $response->json('data.mentor_profile.completion_percent'), 'missing: '.json_encode($response->json('data.mentor_profile.completion_missing')));

        Achievement::create([
            'mentor_profile_id' => $mentor->mentorProfile->id,
            'title' => 'Award',
            'description' => 'Won',
        ]);
        $this->assertSame(80, $mentor->mentorProfile->fresh()->completion_percent);

        foreach (['nid', 'occupation'] as $type) {
            $this->actingAs($mentor, 'sanctum')
                ->post("/api/v1/profile/documents/{$type}", ['file' => $this->makeJpegUpload("{$type}.jpg")], ['Accept' => 'application/json'])
                ->assertOk();
        }

        $this->actingAs($mentor, 'sanctum')
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.mentor_profile.completion_percent', 100);
    }

    public function test_document_upload_is_private_and_never_exposed_publicly(): void
    {
        Storage::fake('r2');

        $mentor = $this->makeMentor(verified: true, complete: true);

        $this->actingAs($mentor, 'sanctum')
            ->post('/api/v1/profile/documents/nid', [
                'file' => $this->makeJpegUpload('nid.jpg'),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.mentor_profile.has_nid_photo', true)
            ->assertJsonMissingPath('data.mentor_profile.nid_photo_path');

        $this->getJson('/api/v1/mentors')
            ->assertOk()
            ->assertDontSee('documents/nid', false);
    }

    public function test_avatar_upload_stores_cloudinary_url_and_public_id_and_deletes_previous(): void
    {
        $mentor = $this->makeMentor(verified: false, complete: false);
        $mentor->mentorProfile->update([
            'avatar_url' => 'https://res.cloudinary.com/demo/image/upload/v1/avatars/old.jpg',
            'avatar_public_id' => 'avatars/old',
        ]);

        $deleted = [];
        $this->mock(CloudinaryImageService::class, function ($mock) use (&$deleted) {
            $mock->shouldReceive('upload')->once()
                ->with(Mockery::type(UploadedFile::class), Mockery::pattern('/^avatars\/\d+$/'), 512)
                ->andReturn(['public_id' => 'avatars/new', 'secure_url' => 'https://res.cloudinary.com/demo/image/upload/v2/avatars/new.jpg']);
            $mock->shouldReceive('delete')->once()->with('avatars/old')
                ->andReturnUsing(function ($publicId) use (&$deleted) {
                    $deleted[] = $publicId;
                });
        });

        $this->actingAs($mentor, 'sanctum')
            ->post('/api/v1/profile/avatar', ['file' => $this->makeJpegUpload('avatar.jpg')], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.mentor_profile.avatar_url', 'https://res.cloudinary.com/demo/image/upload/v2/avatars/new.jpg')
            ->assertJsonMissingPath('data.mentor_profile.avatar_public_id');

        $this->assertSame('avatars/new', $mentor->mentorProfile->fresh()->avatar_public_id);
        $this->assertSame(['avatars/old'], $deleted);
    }

    public function test_cover_upload_stores_cloudinary_url_and_public_id_and_delete_clears_it(): void
    {
        $mentor = $this->makeMentor(verified: false, complete: false);
        $mentor->mentorProfile->update([
            'cover_url' => 'https://res.cloudinary.com/demo/image/upload/v1/covers/old.jpg',
            'cover_public_id' => 'covers/old',
        ]);

        $deleted = [];
        $this->mock(CloudinaryImageService::class, function ($mock) use (&$deleted) {
            $mock->shouldReceive('upload')->once()
                ->with(Mockery::type(UploadedFile::class), Mockery::pattern('/^covers\/\d+$/'), 1600)
                ->andReturn(['public_id' => 'covers/new', 'secure_url' => 'https://res.cloudinary.com/demo/image/upload/v2/covers/new.jpg']);
            $mock->shouldReceive('delete')->andReturnUsing(function ($publicId) use (&$deleted) {
                $deleted[] = $publicId;
            });
        });

        $this->actingAs($mentor, 'sanctum')
            ->post('/api/v1/profile/cover', ['file' => $this->makeJpegUpload('cover.jpg')], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.mentor_profile.cover_url', 'https://res.cloudinary.com/demo/image/upload/v2/covers/new.jpg')
            ->assertJsonMissingPath('data.mentor_profile.cover_public_id');

        $this->assertSame('covers/new', $mentor->mentorProfile->fresh()->cover_public_id);
        $this->assertSame(['covers/old'], $deleted);

        $this->actingAs($mentor, 'sanctum')
            ->deleteJson('/api/v1/profile/cover')
            ->assertOk()
            ->assertJsonPath('data.mentor_profile.cover_url', null);

        $this->assertSame(['covers/old', 'covers/new'], $deleted);
        $this->assertNull($mentor->mentorProfile->fresh()->cover_public_id);
    }

    public function test_achievement_image_upload_replace_and_delete_use_cloudinary(): void
    {
        $mentor = $this->makeMentor(verified: false, complete: false);
        $profile = $mentor->mentorProfile;
        $deleted = [];
        $uploads = [
            ['public_id' => 'achievements/first', 'secure_url' => 'https://res.cloudinary.com/demo/image/upload/v1/achievements/first.jpg'],
            ['public_id' => 'achievements/second', 'secure_url' => 'https://res.cloudinary.com/demo/image/upload/v2/achievements/second.jpg'],
        ];

        $this->mock(CloudinaryImageService::class, function ($mock) use (&$deleted, &$uploads) {
            $mock->shouldReceive('upload')->twice()
                ->with(Mockery::type(UploadedFile::class), Mockery::pattern('/^achievements\/\d+$/'), Mockery::any())
                ->andReturnUsing(function () use (&$uploads) {
                    return array_shift($uploads);
                });
            $mock->shouldReceive('delete')->with(Mockery::any())
                ->andReturnUsing(function ($publicId) use (&$deleted) {
                    $deleted[] = $publicId;
                });
        });

        $created = $this->actingAs($mentor, 'sanctum')
            ->post('/api/v1/achievements', [
                'title' => 'Best Mentor',
                'image' => $this->makeJpegUpload('award.jpg'),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.image_url', 'https://res.cloudinary.com/demo/image/upload/v1/achievements/first.jpg')
            ->assertJsonMissingPath('data.image_public_id');

        $achievementId = $created->json('data.id');
        $this->assertDatabaseHas('achievements', ['id' => $achievementId, 'image_public_id' => 'achievements/first']);

        $this->actingAs($mentor, 'sanctum')
            ->post("/api/v1/achievements/{$achievementId}", [
                '_method' => 'PUT',
                'title' => 'Best Mentor',
                'image' => $this->makeJpegUpload('award2.jpg'),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.image_url', 'https://res.cloudinary.com/demo/image/upload/v2/achievements/second.jpg');

        $this->actingAs($mentor, 'sanctum')
            ->deleteJson("/api/v1/achievements/{$achievementId}")
            ->assertOk();

        $this->assertSame(['achievements/first', 'achievements/second'], $deleted);
        $this->assertDatabaseMissing('achievements', ['id' => $achievementId]);
        $this->assertNotNull($profile->fresh());
    }

    public function test_document_upload_preview_and_delete_use_r2_disk(): void
    {
        Storage::fake('r2');

        $mentor = $this->makeMentor(verified: false, complete: false);

        $this->actingAs($mentor, 'sanctum')
            ->post('/api/v1/profile/documents/nid', ['file' => $this->makeJpegUpload('nid.jpg')], ['Accept' => 'application/json'])
            ->assertOk();

        $path = $mentor->mentorProfile->fresh()->nid_photo_path;
        $this->assertNotEmpty($path);
        Storage::disk('r2')->assertExists($path);

        $preview = $this->actingAs($mentor, 'sanctum')
            ->getJson('/api/v1/profile/documents/nid')
            ->assertOk()
            ->assertJsonStructure(['data' => ['url', 'expires_at']]);
        $this->assertNotEmpty($preview->json('data.url'));
        $this->assertTrue(now()->parse($preview->json('data.expires_at'))->isFuture());

        // Another user has no document of their own to preview.
        $other = $this->makeMentor(verified: false, complete: false);
        $this->actingAs($other, 'sanctum')
            ->getJson('/api/v1/profile/documents/nid')
            ->assertNotFound();

        // Replacing the document deletes the previous R2 object.
        $this->actingAs($mentor, 'sanctum')
            ->post('/api/v1/profile/documents/nid', ['file' => $this->makeJpegUpload('nid2.jpg')], ['Accept' => 'application/json'])
            ->assertOk();
        Storage::disk('r2')->assertMissing($path);

        $newPath = $mentor->mentorProfile->fresh()->nid_photo_path;
        $this->actingAs($mentor, 'sanctum')
            ->deleteJson('/api/v1/profile/documents/nid')
            ->assertOk()
            ->assertJsonPath('data.mentor_profile.has_nid_photo', false);
        Storage::disk('r2')->assertMissing($newPath);
    }

    public function test_achievements_are_owner_only(): void
    {
        $mentor = $this->makeMentor(verified: false, complete: true);
        $other = $this->makeMentor(verified: false, complete: true);
        $achievement = $mentor->mentorProfile->achievements()->first();

        $this->actingAs($other, 'sanctum')
            ->deleteJson("/api/v1/achievements/{$achievement->id}")
            ->assertForbidden();

        $this->actingAs($mentor, 'sanctum')
            ->deleteJson("/api/v1/achievements/{$achievement->id}")
            ->assertOk();

        $this->assertDatabaseMissing('achievements', ['id' => $achievement->id]);
    }

    public function test_presence_heartbeat_marks_user_online(): void
    {
        $user = User::factory()->create(['last_seen_at' => now()->subHour()]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/auth/presence')
            ->assertOk()
            ->assertJsonPath('data.is_online', true);

        $this->assertTrue($user->fresh()->is_online);
    }

    public function test_dashboard_stats_sum_completed_sessions_only(): void
    {
        $mentor = $this->makeMentor(verified: true, complete: true);
        $student = User::factory()->student()->create();

        Session::create([
            'title' => 'Done this month', 'mentor_id' => $mentor->id, 'student_id' => $student->id,
            'scheduled_at' => now(), 'duration_minutes' => 30, 'status' => 'completed', 'price' => 300, 'payment_status' => 'paid',
        ]);
        Session::create([
            'title' => 'Done last month', 'mentor_id' => $mentor->id, 'student_id' => $student->id,
            'scheduled_at' => now()->subMonth(), 'duration_minutes' => 60, 'status' => 'completed', 'price' => 600, 'payment_status' => 'paid',
        ]);
        Session::create([
            'title' => 'Not done', 'mentor_id' => $mentor->id, 'student_id' => $student->id,
            'scheduled_at' => now(), 'duration_minutes' => 30, 'status' => 'scheduled', 'price' => 9999,
        ]);

        $this->actingAs($mentor, 'sanctum')
            ->getJson('/api/v1/auth/stats')
            ->assertOk()
            ->assertJsonPath('data.totals.money', 900)
            ->assertJsonPath('data.totals.minutes', 90)
            ->assertJsonPath('data.totals.completed_sessions', 2)
            ->assertJsonCount(6, 'data.series');
    }

    public function test_public_student_profile_and_reviews_endpoint(): void
    {
        $student = User::factory()->student()->create();
        $student->studentProfile()->create([
            'bio' => 'HSC student',
            'current_education_level' => 'hsc',
            'institution_name' => 'Dhaka College',
        ]);

        $this->getJson("/api/v1/students/{$student->id}")
            ->assertOk()
            ->assertJsonPath('data.student_profile.institution_name', 'Dhaka College');

        $mentor = $this->makeMentor(verified: true, complete: true);
        $this->getJson("/api/v1/students/{$mentor->id}")->assertNotFound();
    }
}
