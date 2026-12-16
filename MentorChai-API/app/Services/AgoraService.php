<?php

namespace App\Services;

use App\Models\Session;
use BoogieFromZk\AgoraToken\RtcTokenBuilder2;

/**
 * Builds short-lived Agora RTC tokens server-side so the App
 * Certificate never reaches the browser. One channel per session;
 * both participants join as publishers (1-to-1 mentoring call).
 */
class AgoraService
{
    /** Token lifetime in seconds (safely above a 3-hour session). */
    public const TOKEN_EXPIRE_SECONDS = 14400;

    public function isConfigured(): bool
    {
        return ! empty(config('services.agora.app_id'))
            && ! empty(config('services.agora.app_certificate'));
    }

    public function channelNameFor(Session $session): string
    {
        return 'mentorchai-session-'.$session->id;
    }

    public function buildRtcToken(int $uid, string $channelName): string
    {
        return RtcTokenBuilder2::buildTokenWithUid(
            (string) config('services.agora.app_id'),
            (string) config('services.agora.app_certificate'),
            $channelName,
            $uid,
            RtcTokenBuilder2::ROLE_PUBLISHER,
            self::TOKEN_EXPIRE_SECONDS,
            self::TOKEN_EXPIRE_SECONDS,
        );
    }
}
