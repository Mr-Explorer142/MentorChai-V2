import { SectionPageHeader } from "@/components/common/SectionPageHeader"
import { Pricing } from "@/features/landing/Pricing"
import { CtaBanner } from "@/features/landing/TestimonialsCta"

export function PricingPage() {
  return (
    <main className="flex-1">
      <SectionPageHeader
        eyebrow="Pricing"
        title="Pay per session. That's it."
        description="Mentors set their own BDT rates — no subscriptions, no lock-in, no surprises."
      />
      <Pricing />
      <CtaBanner />
    </main>
  )
}
