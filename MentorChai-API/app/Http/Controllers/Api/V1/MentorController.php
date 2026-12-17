<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MentorResource;
use App\Http\Resources\ReviewResource;
use App\Http\Resources\SessionResource;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MentorController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query()
            ->where('role', 'mentor')
            // Only mentors who are manually verified (DB flag) AND whose
            // profile is 100% complete may appear in the listing.
            ->whereHas('mentorProfile', fn ($p) => $p->where('is_verified', true)->where('completion_percent', 100))
            ->with(['mentorProfile' => fn ($q) => $q->with('achievements')])
            ->withCount([
                'mentoringSessions',
                'mentoringSessions as students_taught_count' => fn ($q) => $q
                    ->select(DB::raw('count(distinct student_id)'))
                    ->where('status', 'completed')
                    ->whereNotNull('student_id'),
            ]);

        if ($search = $request->query('search')) {
            $query->where(function (Builder $q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhereHas('mentorProfile', fn ($p) => $p
                        ->where('headline', 'like', "%{$search}%")
                        ->orWhere('expertise', 'like', "%{$search}%"));
            });
        }

        if ($topic = $request->query('topic') ?? $request->query('expertise')) {
            $query->whereHas('mentorProfile', fn ($p) => $p->where('expertise', 'like', "%{$topic}%"));
        }

        if ($institution = $request->query('institution')) {
            $query->whereHas('mentorProfile', fn ($p) => $p->where('education_history', 'like', "%{$institution}%"));
        }

        if ($minPrice = $request->query('min_price')) {
            $query->whereHas('mentorProfile', fn ($p) => $p->where('hourly_rate', '>=', (float) $minPrice));
        }

        if ($maxPrice = $request->query('max_price')) {
            $query->whereHas('mentorProfile', fn ($p) => $p->where('hourly_rate', '<=', (float) $maxPrice));
        }

        if ($minRating = $request->query('min_rating')) {
            $query->whereHas('mentorProfile', fn ($p) => $p->where('rating_cache', '>=', (float) $minRating));
        }

        if ($status = $request->query('status')) {
            $threshold = now()->subMinutes(3);
            if ($status === 'online') {
                $query->where('last_seen_at', '>=', $threshold);
            } elseif ($status === 'offline') {
                $query->where(fn ($q) => $q->whereNull('last_seen_at')->orWhere('last_seen_at', '<', $threshold));
            }
        }

        $this->applySort($query, (string) $request->query('sort', 'newest'));

        $mentors = $query->paginate((int) $request->query('per_page', 12));

        return MentorResource::collection($mentors)->response();
    }

    private function applySort(Builder $query, string $sort): void
    {
        // Online mentors (active within the last 3 minutes) always rank
        // above offline ones; the requested sort applies within each group.
        $query->orderByRaw('CASE WHEN last_seen_at >= ? THEN 0 ELSE 1 END', [now()->subMinutes(3)]);

        $profileSubquery = fn (string $column) => DB::table('mentor_profiles')
            ->select($column)
            ->whereColumn('mentor_profiles.user_id', 'users.id')
            ->limit(1);

        match ($sort) {
            'price_asc' => $query->orderBy($profileSubquery('hourly_rate'), 'asc'),
            'price_desc' => $query->orderBy($profileSubquery('hourly_rate'), 'desc'),
            'rating_desc' => $query->orderBy($profileSubquery('rating_cache'), 'desc'),
            'students_desc' => $query->orderByDesc('students_taught_count'),
            default => $query->latest('users.created_at'),
        };
    }

    /**
     * Filter metadata for the mentors page: distinct topics/institutions
     * actually present in listed (verified+complete) mentor profiles.
     */
    public function meta(): JsonResponse
    {
        $profiles = User::query()
            ->where('role', 'mentor')
            ->whereHas('mentorProfile', fn ($p) => $p->where('is_verified', true)->where('completion_percent', 100))
            ->with('mentorProfile')
            ->get()
            ->pluck('mentorProfile')
            ->filter();

        $topics = $profiles
            ->flatMap(fn ($p) => $p->expertise ?? [])
            ->filter()
            ->unique()
            ->sortBy(fn ($t) => strtolower((string) $t))
            ->values();

        // Top 10 most common skills across listed mentors. Grouped
        // case-insensitively (expertise is free text); the most common
        // casing is kept for display.
        $topSkills = $profiles
            ->flatMap(fn ($p) => $p->expertise ?? [])
            ->map(fn ($skill) => trim((string) $skill))
            ->filter()
            ->groupBy(fn ($skill) => strtolower($skill))
            ->map(function ($group) {
                return [
                    'skill' => $group->mode()[0] ?? $group->first(),
                    'count' => $group->count(),
                ];
            })
            ->sortBy([
                ['count', 'desc'],
                ['skill', 'asc'],
            ])
            ->take(10)
            ->values();

        $institutions = $profiles
            ->flatMap(fn ($p) => collect($p->education_history ?? [])->pluck('institution'))
            ->filter()
            ->unique()
            ->sortBy(fn ($i) => strtolower((string) $i))
            ->values();

        return response()->json([
            'data' => [
                'topics' => $topics,
                'top_skills' => $topSkills,
                'institutions' => $institutions,
                'price_bounds' => [
                    'min' => $profiles->isEmpty() ? null : (float) $profiles->min('hourly_rate'),
                    'max' => $profiles->isEmpty() ? null : (float) $profiles->max('hourly_rate'),
                ],
            ],
        ]);
    }

    public function show(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isMentor(), 404);
        $this->abortUnlessVisible($request, $user);

        $user->load([
            'mentorProfile' => fn ($q) => $q->with('achievements')->withCount('reviews'),
            'mentoringSessions' => fn ($q) => $q->where('status', 'scheduled')->orderBy('scheduled_at')->limit(5),
        ])->loadCount([
            'mentoringSessions as students_taught_count' => fn ($q) => $q
                ->select(DB::raw('count(distinct student_id)'))
                ->where('status', 'completed')
                ->whereNotNull('student_id'),
        ]);

        return response()->json(['data' => new MentorResource($user)]);
    }

    /**
     * Hidden (unverified or incomplete) mentors 404 for everyone except
     * their own authenticated self-view / owner preview.
     */
    private function abortUnlessVisible(Request $request, User $user): void
    {
        $profile = $user->mentorProfile;

        if ($profile && $profile->isListed()) {
            return;
        }

        abort_unless($request->user()?->id === $user->id, 404);
    }

    public function sessions(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isMentor(), 404);
        $this->abortUnlessVisible($request, $user);

        $sessions = $user->mentoringSessions()
            ->with(['mentor', 'student'])
            ->orderByDesc('scheduled_at')
            ->paginate(15);

        return SessionResource::collection($sessions)->response();
    }

    public function reviews(Request $request, User $user): JsonResponse
    {
        abort_unless($user->isMentor(), 404);
        $this->abortUnlessVisible($request, $user);

        $reviews = $user->mentorProfile?->reviews()
            ->with('student')
            ->latest()
            ->paginate(15) ?? collect();

        return ReviewResource::collection($reviews)->response();
    }
}
