<?php

namespace Database\Factories;

use App\Models\Session;
use App\Models\SessionMessage;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<SessionMessage>
 */
class SessionMessageFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'session_id' => Session::factory(),
            'user_id' => User::factory(),
            'body' => fake()->sentence(),
        ];
    }
}
