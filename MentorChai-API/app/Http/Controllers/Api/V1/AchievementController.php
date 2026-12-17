<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Achievement\StoreAchievementRequest;
use App\Http\Resources\AchievementResource;
use App\Models\Achievement;
use App\Services\CloudinaryImageService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Throwable;

class AchievementController extends Controller
{
    use AuthorizesRequests;

    public function store(StoreAchievementRequest $request, CloudinaryImageService $images): JsonResponse
    {
        $this->authorize('create', Achievement::class);

        $profile = $request->user()->mentorProfile;
        abort_unless($profile, 422, 'Mentor profile not found.');

        $data = $request->safe()->only(['title', 'description', 'sort_order']);
        $uploaded = null;

        if ($request->hasFile('image')) {
            $uploaded = $images->upload($request->file('image'), "achievements/{$profile->id}", 1200);
            $data['image_url'] = $uploaded['secure_url'];
            $data['image_public_id'] = $uploaded['public_id'];
        }

        try {
            $achievement = $profile->achievements()->create($data);
        } catch (Throwable $e) {
            $images->delete($uploaded['public_id'] ?? null);
            throw $e;
        }

        $profile->recomputeCompletion();

        return (new AchievementResource($achievement))->response()->setStatusCode(201);
    }

    public function update(StoreAchievementRequest $request, Achievement $achievement, CloudinaryImageService $images): JsonResponse
    {
        $this->authorize('update', $achievement);

        $data = $request->safe()->only(['title', 'description', 'sort_order']);
        $uploaded = null;
        $previousPublicId = $achievement->image_public_id;

        if ($request->hasFile('image')) {
            $uploaded = $images->upload($request->file('image'), "achievements/{$achievement->mentor_profile_id}", 1200);
            $data['image_url'] = $uploaded['secure_url'];
            $data['image_public_id'] = $uploaded['public_id'];
        }

        try {
            $achievement->update($data);
        } catch (Throwable $e) {
            $images->delete($uploaded['public_id'] ?? null);
            throw $e;
        }

        if ($uploaded) {
            $images->delete($previousPublicId);
        }

        $achievement->mentorProfile?->recomputeCompletion();

        return response()->json(['data' => new AchievementResource($achievement)]);
    }

    public function destroy(Achievement $achievement, CloudinaryImageService $images): JsonResponse
    {
        $this->authorize('delete', $achievement);

        $profile = $achievement->mentorProfile;
        $publicId = $achievement->image_public_id;
        $achievement->delete();
        $images->delete($publicId);
        $profile?->recomputeCompletion();

        return response()->json(['message' => 'Achievement deleted.']);
    }
}
