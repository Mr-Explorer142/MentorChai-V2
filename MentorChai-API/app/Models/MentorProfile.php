<?php

namespace App\Models;

use Database\Factories\MentorProfileFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MentorProfile extends Model
{
    /** @use HasFactory<MentorProfileFactory> */
    use HasFactory;

    /** @var list<string> */
    public const EDUCATION_LEVELS = ['ssc', 'hsc', 'bachelor', 'honors', 'masters', 'phd', 'other'];

    /** @var list<string> */
    public const OCCUPATIONS = ['student', 'teacher', 'job_holder', 'freelancer', 'business', 'other'];

    protected $fillable = [
        'user_id', 'headline', 'bio', 'expertise', 'hourly_rate', 'avatar_url', 'avatar_public_id', 'cover_url', 'cover_public_id', 'rating_cache',
        'highest_education_level', 'education_history',
        'preferred_working_hours_from', 'preferred_working_hours_to', 'working_days',
        'occupation_type', 'occupation_detail', 'occupation_proof_path', 'nid_photo_path',
        'is_verified', 'completion_percent',
    ];

    protected function casts(): array
    {
        return [
            'expertise' => 'array',
            'education_history' => 'array',
            'working_days' => 'array',
            'hourly_rate' => 'decimal:2',
            'rating_cache' => 'decimal:2',
            'is_verified' => 'boolean',
            'completion_percent' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saved(function (MentorProfile $profile) {
            $profile->recomputeCompletion();
        });

        static::deleted(function (MentorProfile $profile) {
            // Nothing to recompute once the profile is gone.
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function sessions(): HasMany
    {
        return $this->hasMany(Session::class, 'mentor_id', 'user_id');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(Review::class, 'mentor_id', 'user_id');
    }

    public function achievements(): HasMany
    {
        return $this->hasMany(Achievement::class)->orderBy('sort_order')->orderBy('id');
    }

    /**
     * Required-field checklist for the verified badge + mentors listing.
     *
     * @return array{percent: int, missing: list<string>}
     */
    public function completionData(): array
    {
        $history = collect($this->education_history ?? []);
        $levels = $history->pluck('level')->filter()->all();

        $checks = [
            'headline' => filled($this->headline),
            'bio' => filled($this->bio),
            'expertise' => filled($this->expertise),
            'hourly_rate' => (float) $this->hourly_rate > 0,
            'highest_education_level' => filled($this->highest_education_level),
            'education_history' => in_array('ssc', $levels, true)
                && in_array('hsc', $levels, true)
                && $history->every(fn ($e) => filled($e['institution'] ?? null) && filled($e['result'] ?? null) && filled($e['passing_year'] ?? null)),
            'working_hours' => filled($this->preferred_working_hours_from)
                && filled($this->preferred_working_hours_to)
                && $this->preferred_working_hours_to > $this->preferred_working_hours_from,
            'achievements' => $this->achievements()->exists(),
            'occupation' => filled($this->occupation_type)
                && filled($this->occupation_detail)
                && filled($this->occupation_proof_path),
            'nid_photo' => filled($this->nid_photo_path),
        ];

        $missing = array_keys(array_filter($checks, fn (bool $done) => ! $done));

        return [
            'percent' => (int) round((count($checks) - count($missing)) / count($checks) * 100),
            'missing' => $missing,
        ];
    }

    public function isComplete(): bool
    {
        return $this->completionData()['percent'] === 100;
    }

    /** A mentor is listed + badged only when manually verified AND complete. */
    public function isListed(): bool
    {
        return $this->is_verified && (int) $this->completion_percent === 100;
    }

    public function recomputeCompletion(): void
    {
        $percent = $this->completionData()['percent'];

        if ((int) $this->completion_percent !== $percent) {
            $this->forceFill(['completion_percent' => $percent])->saveQuietly();
        }
    }
}
