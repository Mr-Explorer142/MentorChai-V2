<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Live BDT→USD reference rate from Frankfurter (no API key required).
 *
 * Resolution order: fresh API fetch (cached 6h) → last-good cached rate →
 * optional PADDLE_BDT_USD_RATE env fallback → null. Callers decide how to
 * fail; the Paddle booking path turns null into a friendly 503 while the
 * SSLCommerz path never touches this service.
 */
class ExchangeRateService
{
    private const CACHE_KEY = 'paddle.bdt-usd.rate';

    private const LAST_GOOD_KEY = 'paddle.bdt-usd.rate.last-good';

    /** @var array<string, mixed> */
    private array $config;

    public function __construct()
    {
        $this->config = config('services.paddle', []);
    }

    /**
     * @return array{rate: float, date: string|null, source: string}|null
     */
    public function bdtToUsdRate(): ?array
    {
        $cached = Cache::get(self::CACHE_KEY);
        if (is_array($cached) && isset($cached['rate'])) {
            return $cached;
        }

        $fresh = $this->fetchFromFrankfurter();
        if ($fresh !== null) {
            Cache::put(self::CACHE_KEY, $fresh, now()->addHours(6));
            Cache::forever(self::LAST_GOOD_KEY, $fresh);

            return $fresh;
        }

        $lastGood = Cache::get(self::LAST_GOOD_KEY);
        if (is_array($lastGood) && isset($lastGood['rate'])) {
            return $lastGood;
        }

        $fallback = $this->config['fallback_bdt_usd_rate'] ?? null;
        if (filled($fallback) && (float) $fallback > 0) {
            return ['rate' => (float) $fallback, 'date' => null, 'source' => 'env-fallback'];
        }

        return null;
    }

    /** @return array{rate: float, date: string|null, source: string}|null */
    private function fetchFromFrankfurter(): ?array
    {
        $url = (string) ($this->config['exchange_rate_url'] ?? 'https://api.frankfurter.dev/v2/rate/bdt/usd');

        try {
            $response = Http::acceptJson()->connectTimeout(5)->timeout(10)->get($url);
        } catch (ConnectionException $e) {
            Log::warning('Frankfurter exchange-rate request failed.', ['error' => $e->getMessage()]);

            return null;
        }

        if (! $response->successful()) {
            Log::warning('Frankfurter exchange-rate request rejected.', ['status' => $response->status()]);

            return null;
        }

        $rate = $response->json('rate');
        if (! is_numeric($rate) || (float) $rate <= 0) {
            Log::warning('Frankfurter exchange-rate response had no usable rate.', ['body' => $response->body()]);

            return null;
        }

        $date = $response->json('date');

        return [
            'rate' => (float) $rate,
            'date' => is_string($date) ? $date : null,
            'source' => 'frankfurter.dev',
        ];
    }
}
