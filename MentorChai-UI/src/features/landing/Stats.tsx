import { Star } from "lucide-react"

const stats = [
  { value: "12,400+", label: "Sessions held" },
  { value: "850+", label: "Verified mentors" },
  { value: "4.9", label: "Average rating", star: true },
  { value: "৳150", label: "Sessions from" },
]

export function Stats() {
  return (
    <section aria-label="MentorChai in numbers" className="border-y border-border bg-secondary/50">
      <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((stat) => (
          <div key={stat.label} className="text-center">
            <dd className="flex items-center justify-center gap-1.5 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              {stat.value}
              {stat.star && <Star className="size-6 fill-accent text-accent" aria-hidden />}
            </dd>
            <dt className="mt-1 text-sm text-muted-foreground">{stat.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}
