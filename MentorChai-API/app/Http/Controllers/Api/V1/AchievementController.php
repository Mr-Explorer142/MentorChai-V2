<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Achievement\StoreAchievementRequest;
use App\Http\Resources\AchievementResource;
use App\Models\Achievement;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class AchievementController extends Controller
{
    use AuthorizesRequests;

    public function store(StoreAchievementRequest $request): JsonResponse
    {
        $this->authorize('create', Achievement::class);

        $profile = $request->user()->mentorProfile;
        abort_unless($profile, 422, 'Mentor profile not found.');

        $data = $request->safe()->only(['title', 'description', 'sort_order']);

        if ($request->hasFile('image')) {
            $data['image_path'] = $request->file('image')->store("achievements/{$profile->id}", 'public');
        }

        $achievement = $profile->achievements()->create($data);
        $profile->recomputeCompletion();

        return (new AchievementResource($achievement))->response()->setStatusCode(201);
    }

    public function update(StoreAchievementRequest $request, Achievement $achievement): JsonResponse
    {
        $this->authorize('update', $achievement);

        $data = $request->safe()->only(['title', 'description', 'sort_order']);

        if ($request->hasFile('image')) {
            if ($achievement->image_path) {
                Storage::disk('public')->delete($achievement->image_path);
            }
            $data['image_path'] = $request->file('image')->store("achievements/{$achievement->mentor_profile_id}", 'public');
        }

        $achievement->update($data);
        $achievement->mentorProfile?->recomputeCompletion();

        return response()->json(['data' => new AchievementResource($achievement)]);
    }

    public function destroy(Achievement $achievement): JsonResponse
    {
        $this->authorize('delete', $achievement);

        if ($achievement->image_path) {
            Storage::disk('public')->delete($achievement->image_path);
        }

        $profile = $achievement->mentorProfile;
        $achievement->delete();
        $profile?->recomputeCompletion();

        return response()->json(['message' => 'Achievement deleted.']);
    }
}
