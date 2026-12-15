<?php

namespace App\Services;

use App\Models\Session;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Minimal Paddle Billing integration for one-time session bookings.
 *
 * Prices are dynamic (mentor hourly rate × duration, converted BDT→USD at
 * the live Frankfurter rate), so each booking creates a Paddle Transaction
 * with a non-catalog inline price — no dashboard catalog entries needed.
 * Credentials and environment come from config/services.php (PADDLE_* env).
 */
class PaddleService
{
    /** @var array<string, mixed> */
    private array $config;

    public function __construct()
    {
        $this->config = config('services.paddle', []);
    }

    public function isConfigured(): bool
    {
        return filled($this->config['api_key'] ?? null);
    }

    private function baseUrl(): string
    {
        return (($this->config['environment'] ?? 'sandbox') === 'live')
            ? 'https://api.paddle.com'
            : 'https://sandbox-api.paddle.com';
    }

    private function currency(): string
    {
        return (string) ($this->config['currency'] ?? 'USD');
    }

    /**
     * Create a draft Paddle transaction for a pending session and persist
     * the transaction id + charged cents + exchange rate on the session.
     *
     * @param  array{rate: float, date: string|null}  $rateInfo
     * @return array{transaction_id: string, amount_cents: int}
     */
    public function createTransaction(Session $session, User $student, array $rateInfo): array
    {
        abort_unless($this->isConfigured(), 503, 'Paddle payments are not configured.');

        $amountCents = (int) round((float) $session->price * $rateInfo['rate'] * 100);
        abort_unless($amountCents > 0, 503, 'Could not convert the session price for Paddle checkout.');

        $response = $this->request('POST', '/transactions', [
            'currency_code' => $this->currency(),
            'custom_data' => ['session_id' => $session->id],
            'items' => [[
                'quantity' => 1,
                'price' => [
                    'name' => trim($session->title.' — '.$session->duration_minutes.' min mentorship session'),
                    'description' => 'MentorChai instant session #'.$session->id.' with mentor #'.$session->mentor_id,
                    'billing_cycle' => null,
                    'unit_price' => ['amount' => (string) $amountCents, 'currency_code' => $this->currency()],
                    'product' => [
                        'name' => 'MentorChai Mentorship Session',
                        'description' => 'One-time live mentorship session booked on MentorChai.',
                        'tax_category' => 'standard',
                    ],
                ],
            ]],
        ]);

        $transactionId = $response->json('data.id');
        if (! filled($transactionId)) {
            Log::error('Paddle transaction creation failed.', [
                'status' => $response->status(),
                'body' => $response->body(),
                'session_id' => $session->id,
            ]);
            abort(502, 'Paddle rejected the payment request. Please try again.');
        }

        $session->forceFill([
            'payment_gateway' => 'paddle',
            'paddle_transaction_id' => $transactionId,
            'paddle_amount_cents' => $amountCents,
            'exchange_rate' => $rateInfo['rate'],
            'exchange_rate_date' => $rateInfo['date'] ?? null,
        ])->saveQuietly();

        return ['transaction_id' => $transactionId, 'amount_cents' => $amountCents];
    }

    /**
     * Fetch a transaction server-side — the source of truth used by the
     * verify-on-return endpoint (frontend events are never trusted).
     *
     * @return array<string, mixed>|null
     */
    public function fetchTransaction(string $transactionId): ?array
    {
        abort_unless($this->isConfigured(), 503, 'Paddle payments are not configured.');

        try {
            $response = $this->request('GET', '/transactions/'.$transactionId);
        } catch (ConnectionException) {
            return null;
        }

        $data = $response->json('data');

        return is_array($data) ? $data : null;
    }

    /**
     * A fetched (or webhook-delivered) transaction genuinely pays this
     * session only if it is the transaction we created for it, is fully
     * paid, in the expected currency, and for exactly the stored cents.
     *
     * Paddle moves a paid transaction through a brief `paid` interim
     * status (<1s of processing) into `completed` — by the time a
     * checkout returns and verification fetches it, the status is
     * almost always `completed`. Both mean "fully paid" and are
     * accepted; every other check stays exact.
     *
     * @param  array<string, mixed>  $transaction
     */
    public function transactionPaysSession(Session $session, array $transaction): bool
    {
        $customData = $transaction['custom_data'] ?? null;
        $totals = data_get($transaction, 'details.totals');
        $total = is_array($totals) ? ($totals['total'] ?? null) : null;

        $checks = [
            'id_matches' => ($transaction['id'] ?? null) === $session->paddle_transaction_id,
            'status_paid_or_completed' => in_array($transaction['status'] ?? null, ['paid', 'completed'], true),
            'currency_matches' => ($transaction['currency_code'] ?? null) === $this->currency(),
            'custom_session_matches' => is_array($customData) && (int) ($customData['session_id'] ?? 0) === $session->id,
            'total_matches' => is_numeric($total) && (int) $total === (int) $session->paddle_amount_cents,
        ];

        if (in_array(false, $checks, true)) {
            Log::warning('Paddle transaction does not pay this session.', [
                'session_id' => $session->id,
                'checks' => $checks,
                'fetched_status' => $transaction['status'] ?? null,
                'fetched_id' => $transaction['id'] ?? null,
                'expected_cents' => $session->paddle_amount_cents,
                'actual_total' => $total,
            ]);

            return false;
        }

        return true;
    }

    /**
     * Verify a Paddle webhook signature: header `ts=<unix>;v1=<hmac>` where
     * v1 is HMAC-SHA256 of "<ts>.<raw body>" with the endpoint secret.
     * Timestamps older than 5 minutes are rejected (replay protection).
     */
    public function verifyWebhookSignature(string $rawBody, string $signatureHeader): bool
    {
        $secret = (string) ($this->config['webhook_secret'] ?? '');
        if ($secret === '' || $signatureHeader === '') {
            return false;
        }

        $timestamp = null;
        $signature = null;
        foreach (explode(';', $signatureHeader) as $part) {
            [$key, $value] = array_pad(explode('=', trim($part), 2), 2, '');
            if ($key === 'ts') {
                $timestamp = $value;
            } elseif ($key === 'v1') {
                $signature = $value;
            }
        }

        if (! filled($timestamp) || ! filled($signature) || ! ctype_digit(ltrim((string) $timestamp, '-'))) {
            return false;
        }

        if (abs(time() - (int) $timestamp) > 300) {
            return false;
        }

        $expected = hash_hmac('sha256', $timestamp.'.'.$rawBody, $secret);

        return hash_equals($expected, $signature);
    }

    private function request(string $method, string $path, ?array $payload = null): Response
    {
        $headers = [
            'Authorization' => 'Bearer '.$this->config['api_key'],
            'Accept' => 'application/json',
            'Content-Type' => 'application/json',
        ];

        for ($attempt = 1; $attempt <= 2; $attempt++) {
            try {
                $request = Http::withHeaders($headers)->connectTimeout(10)->timeout(30);
                $response = $payload === null
                    ? $request->get($this->baseUrl().$path)
                    : $request->post($this->baseUrl().$path, $payload);
            } catch (ConnectionException $e) {
                if ($attempt === 2) {
                    if ($method === 'GET') {
                        throw $e;
                    }
                    abort(503, 'Paddle is unreachable right now. Please check your connection and try again.');
                }
                Log::warning('Paddle connection failed, retrying.', ['method' => $method, 'path' => $path, 'error' => $e->getMessage()]);

                continue;
            }

            return $response;
        }

        abort(503, 'Paddle is unreachable right now. Please check your connection and try again.');
    }
}
