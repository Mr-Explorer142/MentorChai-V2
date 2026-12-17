<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\DocumentUploadRequest;
use App\Http\Requests\Profile\UpdateMentorProfileRequest;
use App\Http\Requests\Profile\UpdateStudentProfileRequest;
use App\Http\Resources\UserResource;
use App\Services\CloudinaryImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProfileController extends Controller
{
    public function updateMentor(UpdateMentorProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->mentorProfile()->firstOrCreate(['user_id' => $user->id]);
        $profile->update($request->validated());
        $profile->recomputeCompletion();

        return $this->profileResponse($user);
    }

    public function updateStudent(UpdateStudentProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->studentProfile()->firstOrCreate(['user_id' => $user->id]);
        $profile->update($request->validated());

        return $this->profileResponse($user);
    }

    public function uploadAvatar(Request $request, CloudinaryImageService $images): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        $profile = $user->isMentor()
            ? $user->mentorProfile()->firstOrCreate(['user_id' => $user->id])
            : $user->studentProfile()->firstOrCreate(['user_id' => $user->id]);

        $uploaded = $images->upload($request->file('file'), "avatars/{$user->id}", 512);
        $previousPublicId = $profile->avatar_public_id;

        $profile->update([
            'avatar_url' => $uploaded['secure_url'],
            'avatar_public_id' => $uploaded['public_id'],
        ]);
        $images->delete($previousPublicId);

        return $this->profileResponse($user);
    }

    public function uploadCover(Request $request, CloudinaryImageService $images): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
        ]);

        $user = $request->user();
        $profile = $user->isMentor()
            ? $user->mentorProfile()->firstOrCreate(['user_id' => $user->id])
            : $user->studentProfile()->firstOrCreate(['user_id' => $user->id]);

        $uploaded = $images->upload($request->file('file'), "covers/{$user->id}", 1600);
        $previousPublicId = $profile->cover_public_id;

        $profile->update([
            'cover_url' => $uploaded['secure_url'],
            'cover_public_id' => $uploaded['public_id'],
        ]);
        $images->delete($previousPublicId);

        return $this->profileResponse($user);
    }

    public function deleteCover(Request $request, CloudinaryImageService $images): JsonResponse
    {
        $user = $request->user();
        $profile = $user->isMentor() ? $user->mentorProfile : $user->studentProfile;

        if ($profile?->cover_public_id) {
            $images->delete($profile->cover_public_id);
            $profile->update(['cover_url' => null, 'cover_public_id' => null]);
        }

        return $this->profileResponse($user);
    }

    public function uploadDocument(DocumentUploadRequest $request, string $type): JsonResponse
    {
        abort_unless(in_array($type, ['nid', 'occupation'], true), 404);

        $user = $request->user();
        $profile = $user->isMentor()
            ? $user->mentorProfile()->firstOrCreate(['user_id' => $user->id])
            : $user->studentProfile()->firstOrCreate(['user_id' => $user->id]);

        $column = $type === 'nid' ? 'nid_photo_path' : 'occupation_proof_path';
        $previousPath = $profile->{$column};

        $path = $request->file('file')->store("documents/{$type}/{$user->id}", 'r2');
        $profile->update([$column => $path]);

        if ($previousPath) {
            Storage::disk('r2')->delete($previousPath);
        }

        if ($user->isMentor()) {
            $profile->recomputeCompletion();
        }

        return $this->profileResponse($user);
    }

    public function showDocument(Request $request, string $type): JsonResponse
    {
        abort_unless(in_array($type, ['nid', 'occupation'], true), 404);

        $user = $request->user();
        $profile = $user->isMentor() ? $user->mentorProfile : $user->studentProfile;
        $column = $type === 'nid' ? 'nid_photo_path' : 'occupation_proof_path';
        $path = $profile?->{$column};

        abort_unless($path && Storage::disk('r2')->exists($path), 404);

        $expiresAt = now()->addMinutes(15);

        return response()->json([
            'data' => [
                'url' => Storage::disk('r2')->temporaryUrl($path, $expiresAt),
                'expires_at' => $expiresAt->toISOString(),
            ],
        ]);
    }

    public function deleteDocument(Request $request, string $type): JsonResponse
    {
        abort_unless(in_array($type, ['nid', 'occupation'], true), 404);

        $user = $request->user();
        $profile = $user->isMentor() ? $user->mentorProfile : $user->studentProfile;
        $column = $type === 'nid' ? 'nid_photo_path' : 'occupation_proof_path';

        if ($profile?->{$column}) {
            Storage::disk('r2')->delete($profile->{$column});
            $profile->update([$column => null]);
            if ($user->isMentor()) {
                $profile->recomputeCompletion();
            }
        }

        return $this->profileResponse($user);
    }

    private function profileResponse($user): JsonResponse
    {
        $user->load([
            'mentorProfile' => fn ($q) => $q->with('achievements')->withCount('reviews'),
            'studentProfile',
        ]);

        return response()->json(['data' => new UserResource($user)]);
    }
}
