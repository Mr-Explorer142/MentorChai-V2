<?php

namespace Database\Factories;

use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StudentProfile>
 */
class StudentProfileFactory extends Factory
{
    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->student(),
            'bio' => fake()->paragraph(),
            'learning_goals' => fake()->sentence(),
            'current_education_level' => 'hsc',
            'institution_name' => 'Dhaka College',
            'occupation_type' => 'student',
            'occupation_detail' => 'HSC candidate, Dhaka',
            'occupation_proof_path' => 'documents/occupation/factory-student-id.jpg',
            'nid_photo_path' => 'documents/nid/factory-nid.jpg',
        ];
    }
}
