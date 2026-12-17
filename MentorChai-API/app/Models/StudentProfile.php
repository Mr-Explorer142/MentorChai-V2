<?php

namespace App\Models;

use Database\Factories\StudentProfileFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentProfile extends Model
{
    /** @use HasFactory<StudentProfileFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id', 'bio', 'learning_goals', 'avatar_url', 'avatar_public_id', 'cover_url', 'cover_public_id',
        'current_education_level', 'institution_name',
        'occupation_type', 'occupation_detail', 'occupation_proof_path', 'nid_photo_path',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
