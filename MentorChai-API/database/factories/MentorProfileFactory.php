<?php

namespace Database\Factories;

use App\Models\MentorProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MentorProfile>
 */
class MentorProfileFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $topics = ['Higher Math', 'Physics', 'IELTS English', 'Laravel', 'React', 'Data Science'];

        return [
            'user_id' => User::factory()->mentor(),
            'headline' => fake()->randomElement($topics).' Mentor',
            'bio' => fake()->paragraph(),
            'expertise' => fake()->randomElements($topics, fake()->numberBetween(1, 3)),
            'hourly_rate' => fake()->randomFloat(0, 300, 800),
            'avatar_url' => null,
            'rating_cache' => fake()->randomFloat(2, 4, 5),
            'highest_education_level' => 'masters',
            'education_history' => [
                ['level' => 'ssc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2012],
                ['level' => 'hsc', 'institution' => 'Notre Dame College', 'result' => 'GPA 5.00', 'passing_year' => 2014],
                ['level' => 'bachelor', 'institution' => 'University of Dhaka', 'result' => 'CGPA 3.80', 'passing_year' => 2018],
            ],
            'preferred_working_hours_from' => '17:00',
            'preferred_working_hours_to' => '21:00',
            'working_days' => ['Saturday', 'Monday', 'Wednesday'],
            'occupation_type' => 'teacher',
            'occupation_detail' => 'Lecturer, Dhaka',
            'occupation_proof_path' => 'documents/occupation/factory-proof.jpg',
            'nid_photo_path' => 'documents/nid/factory-nid.jpg',
            'is_verified' => false,
            'completion_percent' => 0,
        ];
    }
}
