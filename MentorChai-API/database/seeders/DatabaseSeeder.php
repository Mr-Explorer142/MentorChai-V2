<?php

namespace Database\Seeders;

use App\Models\Achievement;
use App\Models\MentorProfile;
use App\Models\Review;
use App\Models\Session;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $demoMentor = User::create([
            'name' => 'Nusrat Jahan',
            'email' => 'mentor@mentorchai.test',
            'password' => Hash::make('password'),
            'role' => 'mentor',
            'last_seen_at' => now(),
        ]);

        $demoStudent = User::create([
            'name' => 'Sakib Rahman',
            'email' => 'student@mentorchai.test',
            'password' => Hash::make('password'),
            'role' => 'student',
            'last_seen_at' => now()->subMinute(),
        ]);

        StudentProfile::create([
            'user_id' => $demoStudent->id,
            'bio' => 'HSC candidate from Dhaka preparing for the admission test.',
            'learning_goals' => 'Master Higher Math and Physics for HSC + admission, with short live sessions.',
            'current_education_level' => 'hsc',
            'institution_name' => 'Dhaka College',
            'occupation_type' => 'student',
            'occupation_detail' => 'HSC candidate, Dhaka College',
            'occupation_proof_path' => 'documents/occupation/seed-student-id.jpg',
            'nid_photo_path' => 'documents/nid/seed-nid.jpg',
        ]);

        // Locked 100%-complete + manually verified mentors (is_verified=1 in DB,
        // the same flag the owner toggles manually in production).
        $demoProfile = MentorProfile::create([
            'user_id' => $demoMentor->id,
            'headline' => 'HSC Higher Math Mentor',
            'bio' => '8 years teaching HSC Higher Math in Dhaka. I make trigonometry and calculus feel easy in short, focused live sessions.',
            'expertise' => ['Higher Math', 'HSC', 'Admission'],
            'hourly_rate' => 500,
            'rating_cache' => 4.9,
            'highest_education_level' => 'masters',
            'education_history' => [
                ['level' => 'ssc', 'institution' => 'Ideal School & College, Dhaka', 'result' => 'GPA 5.00', 'passing_year' => 2013],
                ['level' => 'hsc', 'institution' => 'Dhaka College', 'result' => 'GPA 5.00', 'passing_year' => 2015],
                ['level' => 'bachelor', 'institution' => 'University of Dhaka', 'result' => 'CGPA 3.85', 'passing_year' => 2019],
                ['level' => 'masters', 'institution' => 'University of Dhaka', 'result' => 'CGPA 3.90', 'passing_year' => 2021],
            ],
            'preferred_working_hours_from' => '17:00',
            'preferred_working_hours_to' => '21:00',
            'working_days' => ['Saturday', 'Monday', 'Wednesday', 'Friday'],
            'occupation_type' => 'teacher',
            'occupation_detail' => 'Lecturer in Mathematics, Dhaka',
            'occupation_proof_path' => 'documents/occupation/seed-teacher-id.jpg',
            'nid_photo_path' => 'documents/nid/seed-nid.jpg',
            'is_verified' => true,
        ]);

        Achievement::create([
            'mentor_profile_id' => $demoProfile->id,
            'title' => 'Best HSC Teacher Award',
            'description' => 'Awarded by the Dhaka Education Board mentors community for outstanding HSC Higher Math results in 2024.',
            'sort_order' => 0,
        ]);
        Achievement::create([
            'mentor_profile_id' => $demoProfile->id,
            'title' => '100+ Students Scored A+',
            'description' => 'Over one hundred HSC students mentored to an A+ in Higher Math between 2020 and 2025.',
            'sort_order' => 1,
        ]);

        $mentorData = [
            [
                'name' => 'Ariful Islam', 'headline' => 'Senior Laravel Developer', 'expertise' => ['Laravel', 'PHP', 'MySQL'],
                'hourly_rate' => 600, 'rating' => 4.9, 'last_seen_at' => now(),
                'highest' => 'masters',
                'education' => [
                    ['level' => 'ssc', 'institution' => 'Rajshahi Government High School', 'result' => 'GPA 5.00', 'passing_year' => 2011],
                    ['level' => 'hsc', 'institution' => 'Rajshahi College', 'result' => 'GPA 4.75', 'passing_year' => 2013],
                    ['level' => 'bachelor', 'institution' => 'RUET', 'result' => 'CGPA 3.70', 'passing_year' => 2017],
                    ['level' => 'masters', 'institution' => 'RUET', 'result' => 'CGPA 3.85', 'passing_year' => 2019],
                ],
                'occupation_type' => 'job_holder', 'occupation_detail' => 'Senior Software Engineer, Dhaka',
            ],
            [
                'name' => 'Tanvir Hasan', 'headline' => 'React & TypeScript Expert', 'expertise' => ['React', 'TypeScript', 'Tailwind CSS'],
                'hourly_rate' => 700, 'rating' => 5.0, 'last_seen_at' => now()->subDay(),
                'highest' => 'bachelor',
                'education' => [
                    ['level' => 'ssc', 'institution' => 'Chattogram Collegiate School', 'result' => 'GPA 5.00', 'passing_year' => 2014],
                    ['level' => 'hsc', 'institution' => 'Chattogram College', 'result' => 'GPA 5.00', 'passing_year' => 2016],
                    ['level' => 'bachelor', 'institution' => 'University of Chittagong', 'result' => 'CGPA 3.90', 'passing_year' => 2020],
                ],
                'occupation_type' => 'freelancer', 'occupation_detail' => 'Frontend Consultant (remote)',
            ],
            [
                'name' => 'Sharmin Akter', 'headline' => 'IELTS & Spoken English Mentor', 'expertise' => ['IELTS', 'English', 'Spoken English'],
                'hourly_rate' => 400, 'rating' => 4.8, 'last_seen_at' => now(),
                'highest' => 'masters',
                'education' => [
                    ['level' => 'ssc', 'institution' => 'Viqarunnisa Noon School, Dhaka', 'result' => 'GPA 5.00', 'passing_year' => 2012],
                    ['level' => 'hsc', 'institution' => 'Viqarunnisa Noon College', 'result' => 'GPA 4.90', 'passing_year' => 2014],
                    ['level' => 'honors', 'institution' => 'Eden Mohila College', 'result' => 'CGPA 3.80', 'passing_year' => 2018],
                    ['level' => 'masters', 'institution' => 'University of Dhaka', 'result' => 'CGPA 3.88', 'passing_year' => 2020],
                ],
                'occupation_type' => 'teacher', 'occupation_detail' => 'English Teacher, Chattogram',
            ],
            [
                'name' => 'Rakibul Islam', 'headline' => 'HSC Physics Mentor (Dhaka)', 'expertise' => ['Physics', 'HSC', 'Admission'],
                'hourly_rate' => 450, 'rating' => 4.9, 'last_seen_at' => now()->subHours(5),
                'highest' => 'masters',
                'education' => [
                    ['level' => 'ssc', 'institution' => 'Cumilla Zilla School', 'result' => 'GPA 5.00', 'passing_year' => 2010],
                    ['level' => 'hsc', 'institution' => 'Dhaka College', 'result' => 'GPA 4.83', 'passing_year' => 2012],
                    ['level' => 'bachelor', 'institution' => 'BUET', 'result' => 'CGPA 3.75', 'passing_year' => 2016],
                    ['level' => 'masters', 'institution' => 'BUET', 'result' => 'CGPA 3.82', 'passing_year' => 2018],
                ],
                'occupation_type' => 'teacher', 'occupation_detail' => 'Physics Lecturer, Dhaka',
            ],
            [
                'name' => 'Mehjabin Rahman', 'headline' => 'Data Science Mentor', 'expertise' => ['Python', 'Data Science', 'Machine Learning'],
                'hourly_rate' => 800, 'rating' => 4.7, 'last_seen_at' => now()->subDays(2),
                'highest' => 'phd',
                'education' => [
                    ['level' => 'ssc', 'institution' => 'Sylhet Government Pilot High School', 'result' => 'GPA 5.00', 'passing_year' => 2009],
                    ['level' => 'hsc', 'institution' => 'Murari Chand College, Sylhet', 'result' => 'GPA 5.00', 'passing_year' => 2011],
                    ['level' => 'bachelor', 'institution' => 'Shahjalal University of Science & Technology', 'result' => 'CGPA 3.95', 'passing_year' => 2015],
                    ['level' => 'masters', 'institution' => 'Shahjalal University of Science & Technology', 'result' => 'CGPA 3.92', 'passing_year' => 2017],
                    ['level' => 'phd', 'institution' => 'University of Dhaka', 'result' => 'Completed 2023', 'passing_year' => 2023],
                ],
                'occupation_type' => 'teacher', 'occupation_detail' => 'Assistant Professor, Sylhet',
            ],
        ];

        $mentors = [$demoMentor];
        foreach ($mentorData as $data) {
            $mentor = User::create([
                'name' => $data['name'],
                'email' => str()->slug($data['name']).'@mentorchai.test',
                'password' => Hash::make('password'),
                'role' => 'mentor',
                'last_seen_at' => $data['last_seen_at'],
            ]);
            $profile = MentorProfile::create([
                'user_id' => $mentor->id,
                'headline' => $data['headline'],
                'bio' => 'Experienced Bangladeshi mentor passionate about practical, affordable learning. Book a quick session to get unstuck fast.',
                'expertise' => $data['expertise'],
                'hourly_rate' => $data['hourly_rate'],
                'rating_cache' => $data['rating'],
                'highest_education_level' => $data['highest'],
                'education_history' => $data['education'],
                'preferred_working_hours_from' => '18:00',
                'preferred_working_hours_to' => '22:00',
                'working_days' => ['Sunday', 'Tuesday', 'Thursday'],
                'occupation_type' => $data['occupation_type'],
                'occupation_detail' => $data['occupation_detail'],
                'occupation_proof_path' => 'documents/occupation/seed-proof.jpg',
                'nid_photo_path' => 'documents/nid/seed-nid.jpg',
                'is_verified' => true,
            ]);
            Achievement::create([
                'mentor_profile_id' => $profile->id,
                'title' => 'Top Rated Mentor',
                'description' => 'Recognized among MentorChai\'s top-rated Bangladeshi mentors by students.',
                'sort_order' => 0,
            ]);
            $mentors[] = $mentor;
        }

        $students = [$demoStudent];
        foreach (['Anika Tabassum', 'Priya Chowdhury', 'Farhana Ahmed'] as $i => $name) {
            $student = User::create([
                'name' => $name,
                'email' => str()->slug($name).'@mentorchai.test',
                'password' => Hash::make('password'),
                'role' => 'student',
                'last_seen_at' => now()->subHours($i + 2),
            ]);
            StudentProfile::create([
                'user_id' => $student->id,
                'bio' => 'Eager learner from Bangladesh looking for short, practical mentoring sessions.',
                'learning_goals' => 'Learn by building real skills with mentor guidance.',
                'current_education_level' => 'bachelor',
                'institution_name' => 'University of Dhaka',
                'occupation_type' => 'student',
                'occupation_detail' => 'Student, University of Dhaka',
                'occupation_proof_path' => 'documents/occupation/seed-student-id.jpg',
            ]);
            $students[] = $student;
        }

        $titles = [
            'HSC Higher Math: Trigonometry', 'React Hooks Deep-Dive', 'IELTS Speaking Practice',
            'Physics: Circular Motion Basics', 'Laravel API from Zero', 'Admission Math Shortcuts',
            'Spoken English Fluency', 'First Steps in Machine Learning',
        ];

        foreach ($mentors as $i => $mentor) {
            $hourlyRate = (float) $mentor->mentorProfile->hourly_rate;

            $completed = Session::create([
                'title' => $titles[$i % count($titles)],
                'mentor_id' => $mentor->id,
                'student_id' => $students[$i % count($students)]->id,
                'scheduled_at' => now()->subDays(2),
                'duration_minutes' => 30,
                'status' => 'completed',
                'price' => round($hourlyRate * 0.5),
            ]);

            // A few older completed sessions so dashboard charts have history.
            Session::create([
                'title' => $titles[($i + 2) % count($titles)],
                'mentor_id' => $mentor->id,
                'student_id' => $students[($i + 2) % count($students)]->id,
                'scheduled_at' => now()->subMonths(2)->subDays($i),
                'duration_minutes' => 45,
                'status' => 'completed',
                'price' => round($hourlyRate * 0.75),
            ]);

            Session::create([
                'title' => $titles[($i + 3) % count($titles)],
                'mentor_id' => $mentor->id,
                'student_id' => $students[($i + 1) % count($students)]->id,
                'scheduled_at' => now()->addDays(1 + ($i % 4)),
                'duration_minutes' => 30,
                'status' => 'scheduled',
                'price' => round($hourlyRate * 0.5),
            ]);

            Review::create([
                'session_id' => $completed->id,
                'mentor_id' => $mentor->id,
                'student_id' => $completed->student_id,
                'rating' => 5,
                'comment' => 'Clear, practical and super affordable. Got unstuck in one short session!',
            ]);
        }

        Session::create([
            'title' => 'Live: HSC Math Problem Solving',
            'mentor_id' => $demoMentor->id,
            'student_id' => $demoStudent->id,
            'scheduled_at' => now(),
            'duration_minutes' => 45,
            'status' => 'live',
            'price' => 375,
        ]);

        // Recompute cached completion now that achievements exist.
        MentorProfile::query()->each(fn (MentorProfile $p) => $p->recomputeCompletion());
    }
}
