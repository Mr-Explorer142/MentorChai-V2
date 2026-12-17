<?php

namespace Database\Factories;

use App\Models\Achievement;
use App\Models\MentorProfile;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Achievement>
 */
class AchievementFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'mentor_profile_id' => MentorProfile::factory(),
            'title' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'image_url' => null,
            'image_public_id' => null,
            'sort_order' => 0,
        ];
    }
}
