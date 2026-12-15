export type UserRole = "mentor" | "student"

export type EducationLevel =
  | "ssc"
  | "hsc"
  | "bachelor"
  | "honors"
  | "masters"
  | "phd"
  | "other"

export type OccupationType =
  | "student"
  | "teacher"
  | "job_holder"
  | "freelancer"
  | "business"
  | "other"

export interface EducationEntry {
  level: EducationLevel
  institution: string
  result: string
  passing_year: number
}

export interface Achievement {
  id: number
  mentor_profile_id: number
  title: string
  description: string | null
  image_url: string | null
  sort_order: number
}

export interface MentorProfile {
  id: number
  user_id: number
  headline: string
  bio: string | null
  expertise: string[]
  hourly_rate: number
  avatar_url: string | null
  rating: number
  reviews_count?: number
  highest_education_level: EducationLevel | null
  education_history: EducationEntry[]
  preferred_working_hours_from: string | null
  preferred_working_hours_to: string | null
  working_days: string[]
  occupation_type: OccupationType | null
  occupation_detail: string | null
  has_occupation_proof: boolean
  has_nid_photo: boolean
  is_verified: boolean
  achievements?: Achievement[]
  completion_percent?: number
  completion_missing?: string[]
  is_listed?: boolean
}

export interface StudentProfile {
  id: number
  user_id: number
  bio: string | null
  learning_goals: string | null
  avatar_url: string | null
  current_education_level: EducationLevel | null
  institution_name: string | null
  occupation_type: OccupationType | null
  occupation_detail: string | null
  has_occupation_proof: boolean
  has_nid_photo: boolean
}

export interface User {
  id: number
  name: string
  email: string
  role: UserRole
  is_online: boolean
  last_seen_at?: string | null
  mentor_profile?: MentorProfile | null
  student_profile?: StudentProfile | null
  profile?: MentorProfile | null
  students_taught?: number
  created_at?: string
}

/** Normalized mentor shape used across the UI. */
export interface Mentor {
  id: number
  name: string
  email: string
  headline: string
  bio: string | null
  expertise: string[]
  hourlyRate: number
  rating: number
  reviewsCount: number
  isVerified: boolean
  isOnline: boolean
  studentsTaught: number
  institutions: string[]
}

export type SessionStatus = "scheduled" | "live" | "completed" | "cancelled"

export interface Review {
  id: number
  session_id: number
  mentor_id: number
  student_id: number
  student?: User
  mentor?: User
  rating: number
  comment: string | null
  created_at?: string
}

export interface MentorshipSession {
  id: number
  title: string
  mentor_id: number
  student_id: number | null
  mentor?: User
  student?: User | null
  scheduled_at: string
  duration_minutes: number
  status: SessionStatus
  price: number
  payment_status?: "pending" | "paid" | "failed" | "cancelled"
  payment_gateway?: "sslcommerz" | "paddle"
  paid_at?: string | null
  review?: Review | null
}

export interface AuthResponse {
  data: User
  token: string
  token_type: string
}

export interface PaginatedResponse<T> {
  data: T[]
  links?: unknown
  meta?: unknown
}

export interface DashboardStats {
  role: UserRole
  series: { month: string; label: string; money: number; minutes: number; sessions: number }[]
  totals: { money: number; minutes: number; completed_sessions: number }
}
