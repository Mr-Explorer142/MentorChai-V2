import { BadgeCheck, ClipboardList, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { SectionCard } from "./SectionCard"

export interface QuickFactItem {
  icon: LucideIcon
  label: string
  value: ReactNode
}

interface QuickFactsProps {
  items: QuickFactItem[]
  hasNidPhoto?: boolean
  hasOccupationProof?: boolean
}

function FactRow({ icon: Icon, label, value }: QuickFactItem) {
  return (
    <div className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-0.5 text-sm font-medium text-foreground">{value}</dd>
      </div>
    </div>
  )
}

function VerifiedRow({ label }: { label: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <BadgeCheck className="size-4" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          Verification
        </dt>
        <dd className="mt-0.5 text-sm font-medium text-primary">{label}</dd>
      </div>
    </div>
  )
}

export function QuickFacts({ items, hasNidPhoto, hasOccupationProof }: QuickFactsProps) {
  return (
    <SectionCard icon={ClipboardList} title="Quick facts">
      <dl className="space-y-4">
        {items.map((item) => (
          <FactRow key={item.label} {...item} />
        ))}
        {hasNidPhoto ? <VerifiedRow label="NID verified" /> : null}
        {hasOccupationProof ? <VerifiedRow label="Occupation ID verified" /> : null}
      </dl>
    </SectionCard>
  )
}
