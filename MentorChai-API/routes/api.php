<?php

use App\Http\Controllers\Api\V1\AchievementController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookingController;
use App\Http\Controllers\Api\V1\DashboardStatsController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\MentorController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\PaddlePaymentController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\SessionController;
use App\Http\Controllers\Api\V1\SocialAuthController;
use App\Http\Controllers\Api\V1\StudentController;
use App\Http\Controllers\Api\V1\VideoCallController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {

    Route::get('/health', HealthController::class)->name('health');

    Route::post('/auth/register', [AuthController::class, 'register'])->name('auth.register');
    Route::post('/auth/login', [AuthController::class, 'login'])->name('auth.login');
    Route::post('/auth/social/exchange', [SocialAuthController::class, 'exchange'])
        ->middleware('throttle:10,1')
        ->name('auth.social.exchange');

    Route::get('/mentors', [MentorController::class, 'index'])->name('mentors.index');
    Route::get('/mentors/meta', [MentorController::class, 'meta'])->name('mentors.meta');
    Route::get('/mentors/{user}', [MentorController::class, 'show'])->name('mentors.show');
    Route::get('/mentors/{user}/sessions', [MentorController::class, 'sessions'])->name('mentors.sessions');
    Route::get('/mentors/{user}/reviews', [MentorController::class, 'reviews'])->name('mentors.reviews');

    // SSLCommerz callbacks (called by the gateway, not the browser app).
    Route::post('/payments/sslcommerz/success', [PaymentController::class, 'success'])->name('payments.sslcommerz.success');
    Route::post('/payments/sslcommerz/fail', [PaymentController::class, 'fail'])->name('payments.sslcommerz.fail');
    Route::post('/payments/sslcommerz/cancel', [PaymentController::class, 'cancel'])->name('payments.sslcommerz.cancel');
    Route::post('/payments/sslcommerz/ipn', [PaymentController::class, 'ipn'])->name('payments.sslcommerz.ipn');

    // Paddle: public rate quote + signature-verified webhook.
    Route::get('/payments/paddle/exchange-rate', [PaddlePaymentController::class, 'exchangeRate'])->name('payments.paddle.exchange-rate');
    Route::post('/payments/paddle/webhook', [PaddlePaymentController::class, 'webhook'])->name('payments.paddle.webhook');

    Route::get('/students/{user}', [StudentController::class, 'show'])->name('students.show');
    Route::get('/students/{user}/reviews', [StudentController::class, 'reviews'])->name('students.reviews');

    // Reachable with a limited token before email verification.
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout'])->name('auth.logout');
        Route::get('/auth/me', [AuthController::class, 'me'])->name('auth.me');
        Route::post('/auth/verify-email', [AuthController::class, 'verifyEmail'])
            ->middleware('throttle:6,1')
            ->name('auth.verify-email');
        Route::post('/auth/resend-verification', [AuthController::class, 'resendVerification'])
            ->middleware('throttle:5,1')
            ->name('auth.resend-verification');
    });

    // Core features require a verified email.
    Route::middleware(['auth:sanctum', 'verified'])->group(function () {
        Route::post('/auth/presence', [AuthController::class, 'presence'])->name('auth.presence');
        Route::get('/auth/stats', DashboardStatsController::class)->name('auth.stats');

        Route::patch('/profile/mentor', [ProfileController::class, 'updateMentor'])->name('profile.mentor');
        Route::patch('/profile/student', [ProfileController::class, 'updateStudent'])->name('profile.student');
        Route::post('/profile/avatar', [ProfileController::class, 'uploadAvatar'])->name('profile.avatar');
        Route::post('/profile/cover', [ProfileController::class, 'uploadCover'])->name('profile.cover.store');
        Route::delete('/profile/cover', [ProfileController::class, 'deleteCover'])->name('profile.cover.destroy');
        Route::post('/profile/documents/{type}', [ProfileController::class, 'uploadDocument'])->name('profile.documents.store');
        Route::get('/profile/documents/{type}', [ProfileController::class, 'showDocument'])->name('profile.documents.show');
        Route::delete('/profile/documents/{type}', [ProfileController::class, 'deleteDocument'])->name('profile.documents.destroy');

        Route::post('/achievements', [AchievementController::class, 'store'])->name('achievements.store');
        Route::put('/achievements/{achievement}', [AchievementController::class, 'update'])->name('achievements.update');
        Route::delete('/achievements/{achievement}', [AchievementController::class, 'destroy'])->name('achievements.destroy');

        Route::get('/sessions', [SessionController::class, 'index'])->name('sessions.index');
        Route::post('/sessions', [SessionController::class, 'store'])->name('sessions.store');
        Route::get('/sessions/{session}', [SessionController::class, 'show'])->name('sessions.show');
        Route::delete('/sessions/{session}', [SessionController::class, 'destroy'])->name('sessions.destroy');
        Route::patch('/sessions/{session}/status', [SessionController::class, 'updateStatus'])->name('sessions.status');
        Route::post('/sessions/{session}/respond', [SessionController::class, 'respond'])->name('sessions.respond');
        Route::post('/sessions/{session}/pay', [SessionController::class, 'pay'])->name('sessions.pay');

        Route::get('/notifications', [NotificationController::class, 'index'])->name('notifications.index');
        Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount'])->name('notifications.unread-count');
        Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('notifications.read-all');
        Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead'])->name('notifications.read');

        Route::post('/sessions/{session}/reviews', [ReviewController::class, 'store'])->name('sessions.reviews.store');

        // Agora video call: token issuance (paid-only), both-leave
        // completion flow, and in-call chat.
        Route::post('/sessions/{session}/video/token', [VideoCallController::class, 'token'])->name('sessions.video.token');
        Route::post('/sessions/{session}/video/end', [VideoCallController::class, 'end'])->name('sessions.video.end');
        Route::post('/sessions/{session}/video/leave', [VideoCallController::class, 'leave'])->name('sessions.video.leave');
        Route::get('/sessions/{session}/video/messages', [VideoCallController::class, 'messages'])->name('sessions.video.messages.index');
        Route::post('/sessions/{session}/video/messages', [VideoCallController::class, 'storeMessage'])->name('sessions.video.messages.store');

        Route::post('/mentors/{user}/book', BookingController::class)->name('mentors.book');
        Route::post('/payments/paddle/verify', [PaddlePaymentController::class, 'verify'])->name('payments.paddle.verify');
    });
});
