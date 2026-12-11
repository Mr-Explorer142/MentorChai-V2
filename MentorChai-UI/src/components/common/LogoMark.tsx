/**
 * MentorChai logo mark: an open book (education) with an amber live-play
 * badge (real-time tutoring sessions) and a subtle chai steam curl.
 * Uses theme CSS variables so it follows the teal/amber palette in both themes.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="MentorChai — open book with a live play badge"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="var(--primary)" />
      {/* chai steam */}
      <path
        d="M25 17c0-2.5 2.5-2.5 2.5-5M32 17c0-2.5 2.5-2.5 2.5-5"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* open book */}
      <path
        d="M11 25c6.5-4 13-4 21 1v21c-8-5-14.5-5-21-1zM53 25c-6.5-4-13-4-21 1v21c8-5 14.5-5 21-1z"
        fill="var(--card)"
      />
      <path d="M32 26v21" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M17 31c3.5-1.6 7-1.8 10.5-.5M17 37c3.5-1.6 7-1.8 10.5-.5M36.5 30.5c3.5-1.3 7-1.1 10.5.5"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* live play badge */}
      <circle cx="48" cy="45" r="10" fill="var(--accent)" stroke="var(--primary)" strokeWidth="2.5" />
      <path d="M45 40.5v9l8-4.5z" fill="var(--accent-foreground)" />
    </svg>
  )
}
