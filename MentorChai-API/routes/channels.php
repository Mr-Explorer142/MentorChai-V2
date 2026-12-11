<?php

use App\Models\Session;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});

Broadcast::channel('mentor.{mentorId}', function ($user, $mentorId) {
    return (string) $user->id === (string) $mentorId;
});

Broadcast::channel('session.{sessionId}', function ($user, $sessionId) {
    $session = Session::find($sessionId);

    return $session && ($user->id === $session->mentor_id || $user->id === $session->student_id);
});
