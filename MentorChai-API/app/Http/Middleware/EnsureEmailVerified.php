<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEmailVerified
{
    /**
     * Block unverified custom-email accounts from every core feature.
     * Only verify/resend/me/logout routes sit outside this middleware.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Please verify your email address to continue.',
                'code' => 'email_not_verified',
            ], 403);
        }

        return $next($request);
    }
}
