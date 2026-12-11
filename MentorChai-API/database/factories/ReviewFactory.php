<?php

namespace Database\Factories;

use App\Models\Review;
use App\Models\Session;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Review>
 */
class ReviewFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        $session = Session::factory()->state(['status' => 'completed']);

        return [
            'session_id' => $session,
            'mentor_id' => User::factory()->mentor(),
            'student_id' => User::factory()->student(),
            'rating' => fake()->numberBetween(4, 5),
            'comment' => fake()->sentence(),
        ];
    }
}
