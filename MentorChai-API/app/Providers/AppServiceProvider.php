<?php

namespace App\Providers;

use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // API-only app: there is no web-session auth, so the broadcasting
        // auth endpoint (used by Echo/Reverb to authorize private
        // channels) must accept Sanctum bearer tokens instead.
        Broadcast::routes(['middleware' => ['auth:sanctum']]);
    }
}
