<?php

namespace App\Services;

use Cloudinary\Api\Upload\UploadApi;
use Cloudinary\Cloudinary;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

class CloudinaryImageService
{
    /**
     * Upload a public image (avatar, achievement image) to Cloudinary.
     *
     * @return array{public_id: string, secure_url: string}
     */
    public function upload(UploadedFile $file, string $folder, int $maxWidth = 1200): array
    {
        $response = $this->api()->upload($file->getRealPath(), [
            'folder' => $folder,
            'public_id' => Str::uuid()->toString(),
            'resource_type' => 'image',
            'overwrite' => false,
            'unique_filename' => false,
            'use_filename' => false,
            'transformation' => [
                ['width' => $maxWidth, 'crop' => 'limit'],
                ['quality' => 'auto', 'fetch_format' => 'auto'],
            ],
        ]);

        return [
            'public_id' => (string) $response['public_id'],
            'secure_url' => (string) $response['secure_url'],
        ];
    }

    public function delete(?string $publicId): void
    {
        if (filled($publicId)) {
            $this->api()->destroy($publicId, ['invalidate' => true]);
        }
    }

    protected function api(): UploadApi
    {
        $config = config('services.cloudinary.url')
            ?: sprintf(
                'cloudinary://%s:%s@%s',
                config('services.cloudinary.api_key'),
                config('services.cloudinary.api_secret'),
                config('services.cloudinary.cloud_name'),
            );

        return (new Cloudinary($config))->uploadApi();
    }
}
