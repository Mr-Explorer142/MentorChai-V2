import {
  BadgeCheck,
  BookOpenCheck,
  Clock,
  Video,
  Wallet,
  type LucideIcon,
} from "lucide-react"

export interface HeroCta {
  label: string
  to: string
}

export interface AvatarStackItem {
  initials: string
  fallbackClassName: string
}

export interface FeatureChipContent {
  icon: LucideIcon
  title: string
  subtitle: string
}

export const heroBadge = {
  label: "Live mentorship, now open",
  icon: BadgeCheck,
  mutedLabel: "Sessions from 30 min",
} as const

export const heroHeadline = {
  line1: "Learn Smarter",
  line2Prefix: "With",
  line2Highlight: "Live",
  line2Suffix: "Mentors",
  line3: "In Short Sessions",
} as const

export const heroSubtext =
  "Real-time one-to-one sessions with verified mentors — flexible short slots that fit your day, at prices anyone can afford."

export const heroCtas: { primary: HeroCta; secondary: HeroCta } = {
  primary: { label: "Find a Mentor", to: "/mentors" },
  secondary: { label: "Become a Mentor", to: "/register" },
}

export const heroSocialProof = {
  avatars: [
    { initials: "NJ", fallbackClassName: "bg-primary/15 text-primary" },
    { initials: "AR", fallbackClassName: "bg-accent/25 text-foreground" },
    { initials: "TS", fallbackClassName: "bg-secondary text-secondary-foreground" },
  ] as AvatarStackItem[],
  overflowLabel: "2K+",
  text: "2K+ learners joined",
}

export const heroFeatures: FeatureChipContent[] = [
  { icon: Video, title: "Live Sessions", subtitle: "Real-time and interactive" },
  { icon: BadgeCheck, title: "Verified Mentors", subtitle: "Vetted professionals" },
  { icon: Wallet, title: "Short & Affordable", subtitle: "Pay per session" },
]

export const heroFloatingCards = {
  liveSession: {
    icon: Video,
    iconTileClassName: "bg-primary/10 text-primary",
    title: "Live Session",
    subtitle: "React for Beginners",
    progressValue: 65,
    progressLabel: "Session progress",
    statusLabel: "Live now",
    avatars: [
      { initials: "MK", fallbackClassName: "bg-primary/15 text-primary" },
      { initials: "FA", fallbackClassName: "bg-accent/25 text-foreground" },
    ] as AvatarStackItem[],
    overflowLabel: "+12",
  },
  progress: {
    icon: BookOpenCheck,
    iconTileClassName: "bg-accent/20 text-foreground",
    title: "Beginner to Advanced",
    subtitle: "Progress tracking",
    progressValue: 75,
    progressLabel: "Learning progress",
    durationLabel: "30 min – 3 hours per session",
    durationIcon: Clock,
  },
} as const

export const heroStudentImageAlt =
  "Student learning live with a mentor in a real-time MentorChai session"
