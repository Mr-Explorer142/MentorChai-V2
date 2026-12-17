import { Check } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

import { SectionHeader } from "./SectionHeader"

const tiers = [
  {
    name: "Quick Question",
    price: "৳150",
    unit: "per 15-min session",
    features: ["One focused problem", "Live screen-share help", "Session summary notes"],
    cta: "Book a quick session",
    featured: false,
  },
  {
    name: "Deep Dive",
    price: "৳300",
    unit: "per 30-min session",
    features: ["Topic deep-dive or code review", "Personalized learning plan", "Follow-up resources"],
    cta: "Book a deep dive",
    featured: true,
  },
  {
    name: "Project Sprint",
    price: "৳550",
    unit: "per 60-min session",
    features: ["Build something real together", "Architecture & debugging help", "Roadmap for next steps"],
    cta: "Start a sprint",
    featured: false,
  },
]

export function Pricing() {
  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="scroll-mt-20 border-y border-border">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <SectionHeader
          eyebrow="Pricing"
          headingId="pricing-heading"
          title="Pay per session. That's it."
          subtitle="Mentors set their own rates — these are typical MentorChai prices. No subscriptions."
        />

        <div className="mx-auto mt-12 grid max-w-md gap-6 md:max-w-none md:grid-cols-3 md:gap-4 lg:gap-6">
          {tiers.map((tier) => (
            <Card
              key={tier.name}
              className={
                tier.featured
                  ? "card-hover relative h-full border-primary/60 shadow-md shadow-primary/10 ring-1 ring-primary/30 hover:-translate-y-0.5"
                  : "card-hover relative h-full hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5"
              }
            >
              {tier.featured && (
                <Badge variant="accent" className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-1 shadow-xs">
                  Most popular
                </Badge>
              )}
              <CardHeader className="text-center md:px-5 lg:px-6">
                <CardTitle className="text-lg">{tier.name}</CardTitle>
                <p className="mt-2">
                  <span className="text-4xl font-bold text-primary md:text-3xl lg:text-4xl">{tier.price}</span>{" "}
                  <span className="text-sm text-muted-foreground md:block md:text-xs lg:inline lg:text-sm">{tier.unit}</span>
                </p>
              </CardHeader>
              <CardContent className="flex-1 md:px-5 lg:px-6">
                <ul className="space-y-2.5 text-sm">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="md:px-5 lg:px-6">
                <Button
                  asChild
                  className="w-full"
                  variant={tier.featured ? "accent" : "outline"}
                >
                  <Link to="/mentors">{tier.cta}</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
