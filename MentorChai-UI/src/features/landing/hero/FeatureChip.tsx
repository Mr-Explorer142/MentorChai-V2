import type { FeatureChipContent } from "./hero.content"

export function FeatureChip({ icon: Icon, title, subtitle }: FeatureChipContent) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <span>
        <span className="block text-sm font-semibold text-card-foreground">{title}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">{subtitle}</span>
      </span>
    </div>
  )
}
