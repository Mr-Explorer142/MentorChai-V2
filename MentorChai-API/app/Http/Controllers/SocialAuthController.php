<?php

namespace App\Http\Controllers;

use App\Services\SocialAuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class SocialAuthController extends Controller
{
    public function __construct(private readonly SocialAuthService $socialAuthService) {}

    public function redirect(Request $request, string $provider): RedirectResponse
    {
        $role = in_array($request->query('role'), ['mentor', 'student'], true)
            ? $request->query('role')
            : 'student';

        $request->session()->put('social_role', $role);
        $request->session()->put('social_remember', $request->boolean('remember', true));

        $driver = Socialite::driver($provider);

        if ($provider === 'github') {
            $driver->scopes(['user:email']);
        }

        return $driver->redirect();
    }

    public function callback(Request $request, string $provider): RedirectResponse
    {
        try {
            $socialUser = Socialite::driver($provider)->user();
        } catch (Throwable) {
            return $this->frontendError('social_failed');
        }

        $email = $socialUser->getEmail();

        if ($provider === 'github' && ! $email) {
            $email = $this->socialAuthService->verifiedGithubEmail($socialUser->token);
        }

        if (! $email) {
            return $this->frontendError('social_email_missing');
        }

        /** @var string $role */
        $role = $request->session()->pull('social_role', 'student');
        $remember = (bool) $request->session()->pull('social_remember', true);

        $user = $this->socialAuthService->findOrCreateUser($provider, $socialUser, $email, $role);
        $user->update(['last_seen_at' => now()]);

        $code = $this->socialAuthService->issueCode($user, $remember);

        return redirect()->away($this->frontendUrl('/auth/callback').'?code='.$code);
    }

    private function frontendError(string $error): RedirectResponse
    {
        return redirect()->away($this->frontendUrl('/login').'?auth_error='.$error);
    }

    private function frontendUrl(string $path): string
    {
        return rtrim((string) config('services.frontend_url'), '/').$path;
    }
}
