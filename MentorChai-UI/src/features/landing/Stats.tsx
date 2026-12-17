import { Star } from "lucide-react"

const stats = [
  { value: "12,400+", label: "Sessions held" },
  { value: "850+", label: "Verified mentors" },
  { value: "4.9", label: "Average rating", star: true },
  { value: "৳150", label: "Sessions from" },
]

export function Stats() {
  return (
    <section aria-label="MentorChai in numbers" className="border-y border-border bg-secondary/50 dark:bg-secondary/30">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={
              "px-4 py-3 text-center " +
              (i % 2 === 1 ? "border-l border-border/70 " : "") +
              (i > 0 ? "lg:border-l lg:border-border/70 " : "") +
              (i > 1 ? "border-t border-border/70 lg:border-t-0 " : "")
            }
          >
            <dd className="flex items-baseline justify-center gap-1.5 text-2xl font-bold tracking-tight text-primary tabular-nums sm:text-3xl">
              {stat.value}
              {stat.star && <Star className="size-5 shrink-0 self-center fill-accent text-accent sm:size-6" aria-hidden />}
            </dd>
            <dt className="mt-1 text-sm text-muted-foreground">{stat.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}
