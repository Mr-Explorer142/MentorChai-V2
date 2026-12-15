<?php

namespace App\Policies;

use App\Models\Session;
use App\Models\User;

class SessionPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Session $session): bool
    {
        return $user->id === $session->mentor_id || $user->id === $session->student_id;
    }

    public function create(User $user): bool
    {
        return $user->isMentor();
    }

    /** A student books an instant session with a mentor (not with themselves). */
    public function book(User $user, User $mentor): bool
    {
        return $user->isStudent() && $user->id !== $mentor->id && $mentor->isMentor();
    }

    public function update(User $user, Session $session): bool
    {
        return $user->id === $session->mentor_id || $user->id === $session->student_id;
    }

    public function delete(User $user, Session $session): bool
    {
        return $user->id === $session->mentor_id;
    }

    /** Only the mentor may accept/reject a pending-approval request. */
    public function respond(User $user, Session $session): bool
    {
        return $user->id === $session->mentor_id;
    }

    /** Only the booked student may pay for an accepted session. */
    public function pay(User $user, Session $session): bool
    {
        return $user->id === $session->student_id;
    }
}
