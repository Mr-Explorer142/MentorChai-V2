import { NotebookPen } from "lucide-react"

/**
 * Education motif: a notebook-and-pen tile trailing a dotted wave.
 * Purely decorative — the adjacent copy carries all meaning.
 */
export function DottedWave() {
  return (
    <div
      className="absolute -left-4 bottom-[24%] z-10 hidden animate-float items-center gap-2 [animation-delay:2.4s] lg:flex"
      aria-hidden
    >
      <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-sm">
        <NotebookPen className="size-5" aria-hidden />
      </span>
      <svg viewBox="0 0 96 20" className="h-5 w-24" aria-hidden focusable="false">
        <path
          d="M2 10 Q 13 1, 24 10 T 46 10 T 68 10 T 90 10"
          fill="none"
          className="stroke-accent"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="0.1 7"
        />
      </svg>
    </div>
  )
}
