<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class VerifyMentor extends Command
{
    protected $signature = 'mentors:verify {email : Mentor email} {--unverify : Remove verification instead}';

    protected $description = 'Manually verify (or unverify) a mentor by toggling mentor_profiles.is_verified in the database';

    public function handle(): int
    {
        $user = User::where('email', $this->argument('email'))
            ->where('role', 'mentor')
            ->with('mentorProfile')
            ->first();

        if (! $user || ! $user->mentorProfile) {
            $this->error('No mentor found with that email.');

            return self::FAILURE;
        }

        $user->mentorProfile->update([
            'is_verified' => ! $this->option('unverify'),
        ]);

        $listed = $user->mentorProfile->isListed()
            ? 'now LISTED on the mentors page with the verified badge'
            : 'flag updated, but still hidden until the profile is 100% complete';

        $this->info(($this->option('unverify') ? 'Unverified' : 'Verified')." {$user->name}. Profile is {$user->mentorProfile->completion_percent}% complete — {$listed}.");

        return self::SUCCESS;
    }
}
