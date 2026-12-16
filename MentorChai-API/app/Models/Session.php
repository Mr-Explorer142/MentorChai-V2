<?php

namespace App\Models;

use Database\Factories\SessionFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Session extends Model
{
    /** @use HasFactory<SessionFactory> */
    use HasFactory;

    protected $table = 'mentorship_sessions';

    protected $fillable = ['title', 'student_note', 'mentor_id', 'student_id', 'scheduled_at', 'duration_minutes', 'status', 'price', 'payment_status', 'payment_gateway', 'paddle_transaction_id', 'paddle_amount_cents', 'exchange_rate', 'exchange_rate_date', 'tran_id', 'val_id', 'paid_at', 'video_end_requested_at', 'video_end_requested_by', 'mentor_left_at', 'student_left_at'];

    public const STATUSES = ['pending_approval', 'scheduled', 'live', 'completed', 'cancelled', 'rejected'];

    public const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'cancelled'];

    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'duration_minutes' => 'integer',
            'price' => 'decimal:2',
            'paddle_amount_cents' => 'integer',
            'exchange_rate' => 'decimal:10',
            'exchange_rate_date' => 'date',
            'paid_at' => 'datetime',
            'video_end_requested_at' => 'datetime',
            'mentor_left_at' => 'datetime',
            'student_left_at' => 'datetime',
        ];
    }

    public function mentor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mentor_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    public function review(): HasOne
    {
        return $this->hasOne(Review::class);
    }

    /** @return HasMany<SessionMessage, $this> */
    public function messages(): HasMany
    {
        return $this->hasMany(SessionMessage::class);
    }
}
