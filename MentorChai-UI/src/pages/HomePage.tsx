import { FeaturedMentors } from "@/features/landing/FeaturedMentors"
import { Features } from "@/features/landing/Features"
import { Hero } from "@/features/landing/hero/Hero"
import { HowItWorks } from "@/features/landing/HowItWorks"
import { Pricing } from "@/features/landing/Pricing"
import { Stats } from "@/features/landing/Stats"
import { CtaBanner, Testimonials } from "@/features/landing/TestimonialsCta"

export function HomePage() {
  return (
    <>
      <Hero />
      <Stats />
      <Features />
      <HowItWorks />
      <FeaturedMentors />
      <Pricing />
      <Testimonials />
      <CtaBanner />
    </>
  )
}
