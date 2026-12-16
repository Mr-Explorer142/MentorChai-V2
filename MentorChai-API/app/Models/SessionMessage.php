<?php

namespace App\Models;

use Database\Factories\SessionMessageFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SessionMessage extends Model
{
    /** @use HasFactory<SessionMessageFactory> */
    use HasFactory;

    /** @var list<string> */
    protected $fillable = ['session_id', 'user_id', 'body'];

    public function session(): BelongsTo
    {
        return $this->belongsTo(Session::class, 'session_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
