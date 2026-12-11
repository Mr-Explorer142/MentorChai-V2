export function SectionPageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="relative overflow-hidden border-b border-border bg-secondary/40">
      <div className="hero-blob-teal pointer-events-none absolute -left-32 -top-32 size-96 rounded-full" aria-hidden />
      <div className="hero-blob-amber pointer-events-none absolute -right-32 top-0 size-80 rounded-full" aria-hidden />
      <div className="relative mx-auto max-w-3xl px-4 pb-10 pt-12 text-center sm:px-6 lg:pt-16">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
