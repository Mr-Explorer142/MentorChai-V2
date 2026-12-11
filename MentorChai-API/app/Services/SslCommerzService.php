<?php

namespace App\Services;

use App\Models\Session;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

/**
 * Minimal SSLCommerz integration used for instant session bookings.
 * Sandbox/live endpoints and credentials come from config/services.php
 * (SSLCZ_* env vars); a missing store configuration fails loudly.
 */
class SslCommerzService
{
    /** @var array{store_id?: string|null, store_password?: string|null, testmode?: bool} */
    private array $config;

    public function __construct()
    {
        $this->config = config('services.sslcommerz', []);
    }

    public function isConfigured(): bool
    {
        return filled($this->config['store_id'] ?? null) && filled($this->config['store_password'] ?? null);
    }

    private function baseUrl(): string
    {
        return ($this->config['testmode'] ?? true)
            ? 'https://sandbox.sslcommerz.com'
            : 'https://securepay.sslcommerz.com';
    }

    /**
     * @return array{tran_id: string, payment_url: string}
     */
    public function initiate(Session $session, User $student): array
    {
        abort_unless($this->isConfigured(), 503, 'Payment gateway is not configured.');

        $tranId = 'MC-'.$session->id.'-'.Str::upper(Str::random(10));
        $session->forceFill(['tran_id' => $tranId])->saveQuietly();

        $response = $this->post($this->baseUrl().'/gwprocess/v4/api.php', [
            'store_id' => $this->config['store_id'],
            'store_passwd' => $this->config['store_password'],
            'total_amount' => number_format((float) $session->price, 2, '.', ''),
            'currency' => 'BDT',
            'tran_id' => $tranId,
            'success_url' => route('payments.sslcommerz.success'),
            'fail_url' => route('payments.sslcommerz.fail'),
            'cancel_url' => route('payments.sslcommerz.cancel'),
            'ipn_url' => route('payments.sslcommerz.ipn'),
            'cus_name' => $student->name,
            'cus_email' => $student->email,
            // Some store configs reject non-numeric phone values; no phone is
            // collected at booking yet, so send a valid-format placeholder.
            'cus_phone' => '01700000000',
            'cus_add1' => 'N/A',
            'cus_city' => 'Dhaka',
            'cus_state' => 'Dhaka',
            'cus_postcode' => '1000',
            'cus_country' => 'Bangladesh',
            'product_name' => $session->title,
            'product_category' => 'Mentorship Session',
            'product_profile' => 'non-physical-goods',
            'shipping_method' => 'NO',
            'num_of_item' => 1,
            'value_a' => (string) $session->id,
        ]);

        $paymentUrl = $response->json('GatewayPageURL') ?? $response->json('redirectGatewayPageURL');

        if (! filled($paymentUrl)) {
            $reason = $response->json('failed_reason') ?? $response->json('error') ?? $response->json('message');
            Log::error('SSLCommerz initiate failed.', [
                'http_status' => $response->status(),
                'gateway_status' => $response->json('status'),
                'failed_reason' => $reason,
                'testmode' => $this->config['testmode'] ?? true,
                'tran_id' => $tranId,
                'session_id' => $session->id,
            ]);
            abort(502, 'Payment gateway rejected the request.'.($reason ? ' ('.$reason.')' : ''));
        }

        return ['tran_id' => $tranId, 'payment_url' => $paymentUrl];
    }

    /**
     * Verify a gateway callback server-side. The validator API is the
     * source of truth: it must confirm VALID/VALIDATED and the amount,
     * currency and tran_id must match this session. (VALIDATED is
     * returned by SSLCommerz on a repeated validation of the same
     * transaction.) The browser/IPN verify_sign is logged as a signal but
     * not required, because the validator response is authoritative.
     */
    public function validateCallback(Session $session, array $payload): bool
    {
        $valId = $payload['val_id'] ?? null;
        $tranId = $payload['tran_id'] ?? null;

        if (! filled($valId) || ! filled($tranId) || $tranId !== $session->tran_id) {
            return false;
        }

        $status = $payload['status'] ?? null;
        if (! in_array($status, ['VALID', 'VALIDATED'], true)) {
            return false;
        }

        if (isset($payload['amount']) && (float) $payload['amount'] !== (float) $session->price) {
            return false;
        }

        $verifySign = (string) ($payload['verify_sign'] ?? '');
        if ($verifySign !== '' && ! hash_equals(md5($this->config['store_password'].$valId), $verifySign)) {
            Log::warning('SSLCommerz callback verify_sign mismatch (continuing to validator).', [
                'tran_id' => $session->tran_id,
                'session_id' => $session->id,
            ]);
        }

        try {
            $response = $this->get($this->baseUrl().'/validator/api/validationserverAPI.php', [
                'val_id' => $valId,
                'store_id' => $this->config['store_id'],
                'store_passwd' => $this->config['store_password'],
                'format' => 'json',
            ]);
        } catch (ConnectionException $e) {
            Log::warning('SSLCommerz validator unreachable.', [
                'tran_id' => $session->tran_id,
                'testmode' => $this->config['testmode'] ?? true,
                'error' => $e->getMessage(),
            ]);

            return false;
        }

        $status = $response->json('status');
        $currency = $response->json('currency_type') ?? $response->json('currency');
        $valid = in_array($status, ['VALID', 'VALIDATED'], true)
            && $response->json('tran_id') === $session->tran_id
            && (float) ($response->json('amount') ?? -1) === (float) $session->price
            && ($currency === null || $currency === 'BDT');

        if (! $valid) {
            Log::warning('SSLCommerz validation rejected callback.', [
                'http_status' => $response->status(),
                'gateway_status' => $status,
                'currency' => $currency,
                'tran_id' => $session->tran_id,
                'session_id' => $session->id,
            ]);
        }

        return $valid;
    }

    /** @param array<string, mixed> $data */
    private function post(string $url, array $data): Response
    {
        return $this->sendWithRetry(fn () => Http::asForm()->acceptJson()->connectTimeout(10)->timeout(30)->post($url, $data), $url);
    }

    /** @param array<string, mixed> $data */
    private function get(string $url, array $data): Response
    {
        return $this->sendWithRetry(fn () => Http::acceptJson()->connectTimeout(10)->timeout(30)->get($url, $data), $url);
    }

    /**
     * Retry once on connection failures (gateway/network hiccups, e.g.
     * cURL 28 timeouts), then fail with a clear, user-facing message.
     * Safe for initiate(): the tran_id is generated before the call, so a
     * retry reuses the same transaction instead of creating a duplicate.
     */
    private function sendWithRetry(callable $send, string $url): Response
    {
        for ($attempt = 1; $attempt <= 2; $attempt++) {
            try {
                return $send();
            } catch (ConnectionException $e) {
                Log::warning('SSLCommerz connection failed.', [
                    'url' => $url,
                    'attempt' => $attempt,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        abort(503, 'Payment gateway is unreachable right now. Please check your connection and try again.');
    }
}
