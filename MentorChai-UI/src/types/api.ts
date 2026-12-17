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
  cover_url: string | null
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
  cover_url: string | null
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
  email_verified?: boolean
  email_verified_at?: string | null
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
  /** Level + institution of the mentor's highest education (for cards). */
  highestEducationLevel: EducationLevel | null
  highestInstitution: string | null
}

export type SessionStatus = "pending_approval" | "scheduled" | "live" | "completed" | "cancelled" | "rejected"

export type NotificationType =
  | "session_requested"
  | "session_accepted"
  | "session_rejected"
  | "session_paid"
  | string

export interface SessionNotificationData {
  type: NotificationType
  message?: string
  session_id?: number
  session_title?: string
  student_note?: string | null
  status?: SessionStatus
  payment_status?: MentorshipSession["payment_status"]
  price?: number
  duration_minutes?: number
  scheduled_at?: string | null
  actor_id?: number | null
  actor_name?: string | null
  mentor_id?: number
  student_id?: number | null
}

export interface AppNotification {
  id: string
  type: NotificationType
  data: SessionNotificationData
  read_at: string | null
  created_at: string | null
}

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
  student_note?: string | null
  scheduled_at: string
  duration_minutes: number
  status: SessionStatus
  price: number
  payment_status?: "pending" | "paid" | "failed" | "cancelled"
  payment_gateway?: "sslcommerz" | "paddle" | null
  paid_at?: string | null
  video_end_requested_at?: string | null
  video_end_requested_by?: number | null
  mentor_left_at?: string | null
  student_left_at?: string | null
  review?: Review | null
}

export interface AuthResponse {
  data: User
  token: string
  token_type: string
  needs_email_verification?: boolean
}

export interface VerifyEmailResponse {
  message: string
  data: User
  needs_email_verification: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  links?: unknown
  meta?: unknown
}

export interface DashboardStats {
  role: UserRole
  series: { month: string; label: string; money: number; minutes: number; sessions: number }[]
  totals: {
    money: number
    minutes: number
    completed_sessions: number
    pending_sessions?: number
    cancelled_sessions?: number
    highest_amount?: number
    average_amount?: number
  }
}
