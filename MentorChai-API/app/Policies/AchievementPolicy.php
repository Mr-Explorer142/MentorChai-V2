<?php

namespace App\Policies;

use App\Models\Achievement;
use App\Models\User;

class AchievementPolicy
{
    public function create(User $user): bool
    {
        return $user->isMentor();
    }

    public function update(User $user, Achievement $achievement): bool
    {
        return $achievement->mentorProfile->user_id === $user->id;
    }

    public function delete(User $user, Achievement $achievement): bool
    {
        return $achievement->mentorProfile->user_id === $user->id;
    }
}
