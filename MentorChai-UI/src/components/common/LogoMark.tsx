/**
 * MentorChai logo mark: a minimal open book (education) on a teal tile,
 * with a single amber live-play triangle integrated at the spine
 * (real-time sessions). Deliberately detail-free so it stays legible
 * from favicon (16px) to navbar (36px) sizes.
 * Uses theme CSS variables so it follows the teal/amber palette in both themes.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="MentorChai — open book with a live play symbol"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="var(--primary)" />
      {/* open book */}
      <path
        d="M14 22c6-4 12-4 18 0v22c-6-4-12-4-18 0zM50 22c-6-4-12-4-18 0v22c6-4 12-4 18 0z"
        fill="var(--card)"
      />
      <path d="M32 22v22" stroke="var(--primary)" strokeWidth="3" strokeLinecap="round" />
      {/* live play, integrated at the spine */}
      <path d="M28 28.5v9l8.5-4.5z" fill="var(--accent)" />
    </svg>
  )
}
