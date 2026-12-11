<?php

namespace Database\Factories;

use App\Models\Session;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Session>
 */
class SessionFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'title' => fake()->words(3, true),
            'mentor_id' => User::factory()->mentor(),
            'student_id' => User::factory()->student(),
            'scheduled_at' => fake()->dateTimeBetween('-1 week', '+2 weeks'),
            'duration_minutes' => fake()->randomElement([15, 30, 45, 60]),
            'status' => 'scheduled',
            'price' => fake()->randomFloat(0, 150, 800),
        ];
    }
}
