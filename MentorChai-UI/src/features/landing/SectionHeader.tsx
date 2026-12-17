import { cn } from "@/lib/utils"

/** Shared eyebrow → title → subtitle block used by every landing section. */
export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = "center",
  headingId,
}: {
  eyebrow: string
  title: string
  subtitle?: string
  align?: "center" | "left"
  headingId: string
}) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
      )}
    >
      <p className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</p>
      <h2 id={headingId} className="mt-2 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {subtitle && (
        <p className={cn("mt-4 text-lg leading-relaxed text-muted-foreground", align === "center" && "mx-auto max-w-xl")}>
          {subtitle}
        </p>
      )}
    </div>
  )
}
