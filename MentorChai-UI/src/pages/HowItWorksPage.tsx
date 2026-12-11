import { SectionPageHeader } from "@/components/common/SectionPageHeader"
import { HowItWorks } from "@/features/landing/HowItWorks"
import { CtaBanner } from "@/features/landing/TestimonialsCta"

export function HowItWorksPage() {
  return (
    <main className="flex-1">
      <SectionPageHeader
        eyebrow="How it works"
        title="From stuck to unstuck in three steps"
        description="Pick a verified mentor, book a short session, and learn live — both dashboards stay in sync the whole way."
      />
      <HowItWorks />
      <CtaBanner />
    </main>
  )
}
