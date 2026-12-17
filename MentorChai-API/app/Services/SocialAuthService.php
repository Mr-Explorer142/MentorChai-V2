<?php

namespace App\Services;

use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Http\Client\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Laravel\Socialite\Contracts\User as SocialiteUser;

class SocialAuthService
{
    /** @var array<int, string> */
    public const PROVIDERS = ['google', 'github'];

    private const CODE_PREFIX = 'social_auth_code:';

    /**
     * Find the user behind a social profile, link it to an existing
     * password account with the same email, or create a new account.
     */
    public function findOrCreateUser(string $provider, SocialiteUser $social, string $email, string $role): User
    {
        $providerId = (string) $social->getId();
        $avatarUrl = $social->getAvatar();

        $account = SocialAccount::query()
            ->where('provider', $provider)
            ->where('provider_id', $providerId)
            ->first();

        if ($account) {
            if ($avatarUrl) {
                $account->update(['avatar_url' => $avatarUrl]);
            }

            return $account->user;
        }

        $user = User::query()->where('email', $email)->first();

        if ($user) {
            $user->socialAccounts()->create([
                'provider' => $provider,
                'provider_id' => $providerId,
                'avatar_url' => $avatarUrl,
            ]);

            // The provider verified ownership of this email address.
            if (! $user->hasVerifiedEmail()) {
                $user->verificationCode()->delete();
                $user->markEmailAsVerified();
            }

            return $user;
        }

        return DB::transaction(function () use ($provider, $providerId, $avatarUrl, $social, $email, $role): User {
            $user = User::create([
                'name' => $social->getName() ?? $social->getNickname() ?? 'MentorChai User',
                'email' => $email,
                'password' => null,
                'email_verified_at' => now(),
                'role' => $role,
                'last_seen_at' => now(),
            ]);

            if ($user->isMentor()) {
                $user->mentorProfile()->create([
                    'headline' => 'Mentor',
                    'expertise' => [],
                    'hourly_rate' => 0,
                ]);
            } else {
                $user->studentProfile()->create([]);
            }

            $user->socialAccounts()->create([
                'provider' => $provider,
                'provider_id' => $providerId,
                'avatar_url' => $avatarUrl,
            ]);

            return $user;
        });
    }

    /**
     * GitHub only exposes an email in the profile when it is public, so
     * fall back to /user/emails and pick the primary verified address.
     */
    public function verifiedGithubEmail(?string $accessToken): ?string
    {
        if (! $accessToken) {
            return null;
        }

        /** @var Collection<int, array<string, mixed>> $emails */
        $emails = Http::withToken($accessToken)
            ->acceptJson()
            ->get('https://api.github.com/user/emails')
            ->collect();

        $primaryVerified = $emails->first(fn (array $entry): bool => ($entry['primary'] ?? false) && ($entry['verified'] ?? false));
        $verified = $emails->first(fn (array $entry): bool => $entry['verified'] ?? false);
        $primary = $emails->first(fn (array $entry): bool => $entry['primary'] ?? false);

        return ($primaryVerified ?? $verified ?? $primary)['email'] ?? null;
    }

    /** Mint a single-use, 5-minute code the SPA exchanges for a Sanctum token. */
    public function issueCode(User $user, bool $remember): string
    {
        $code = Str::random(64);

        Cache::put(self::CODE_PREFIX.hash('sha256', $code), [
            'user_id' => $user->id,
            'remember' => $remember,
        ], now()->addMinutes(5));

        return $code;
    }

    /**
     * Consume (and invalidate) a one-time code.
     *
     * @return array{user_id: int, remember: bool}|null
     */
    public function consumeCode(string $code): ?array
    {
        /** @var array{user_id: int, remember: bool}|null $payload */
        $payload = Cache::pull(self::CODE_PREFIX.hash('sha256', $code));

        return $payload;
    }
}
