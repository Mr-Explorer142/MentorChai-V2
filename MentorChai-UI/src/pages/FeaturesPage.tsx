import { SectionPageHeader } from "@/components/common/SectionPageHeader"
import { CtaBanner } from "@/features/landing/TestimonialsCta"
import { Features } from "@/features/landing/Features"

export function FeaturesPage() {
  return (
    <main className="flex-1">
      <SectionPageHeader
        eyebrow="Features"
        title="Built for short, live learning"
        description="Real-time sync, flexible slots and honest pricing — everything on MentorChai is designed to get you unstuck fast."
      />
      <Features />
      <CtaBanner />
    </main>
  )
}
