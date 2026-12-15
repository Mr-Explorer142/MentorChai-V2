<?php

use App\Models\Session;
use Illuminate\Support\Facades\Broadcast;

// This API authenticates with Sanctum bearer tokens (no web session),
// so channel authorization must resolve the user via the sanctum guard.
Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
}, ['guards' => ['sanctum']]);

Broadcast::channel('mentor.{mentorId}', function ($user, $mentorId) {
    return (string) $user->id === (string) $mentorId;
}, ['guards' => ['sanctum']]);

Broadcast::channel('student.{studentId}', function ($user, $studentId) {
    return (string) $user->id === (string) $studentId;
}, ['guards' => ['sanctum']]);

Broadcast::channel('session.{sessionId}', function ($user, $sessionId) {
    $session = Session::find($sessionId);

    return $session && ($user->id === $session->mentor_id || $user->id === $session->student_id);
}, ['guards' => ['sanctum']]);
