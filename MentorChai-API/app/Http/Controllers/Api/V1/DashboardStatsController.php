<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardStatsController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $column = $user->isMentor() ? 'mentor_id' : 'student_id';

        // All-time totals (completed sessions only).
        $totalsQuery = $user->isMentor()
            ? $user->mentoringSessions()->where('status', 'completed')->where('payment_status', 'paid')
            : $user->bookedSessions()->where('status', 'completed')->where('payment_status', 'paid');

        $totals = [
            'money' => round((float) $totalsQuery->sum('price'), 2),
            'minutes' => (int) $totalsQuery->sum('duration_minutes'),
            'completed_sessions' => $totalsQuery->count(),
        ];

        // Last 6 months, zero-filled, bucketed by scheduled month.
        $start = now()->startOfMonth()->subMonths(5);
        $rows = $totalsQuery
            ->where('scheduled_at', '>=', $start)
            ->get(['scheduled_at', 'price', 'duration_minutes'])
            ->groupBy(fn ($s) => $s->scheduled_at->format('Y-m'));

        $series = [];
        for ($i = 0; $i < 6; $i++) {
            $month = $start->copy()->addMonths($i);
            $key = $month->format('Y-m');
            $bucket = $rows->get($key, collect());

            $series[] = [
                'month' => $key,
                'label' => $month->format('M'),
                'money' => round((float) $bucket->sum('price'), 2),
                'minutes' => (int) $bucket->sum('duration_minutes'),
                'sessions' => $bucket->count(),
            ];
        }

        return response()->json([
            'data' => [
                'role' => $user->role,
                'series' => $series,
                'totals' => $totals,
            ],
        ]);
    }
}
