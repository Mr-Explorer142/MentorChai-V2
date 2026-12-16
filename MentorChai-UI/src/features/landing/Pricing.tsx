import { Check } from "lucide-react"
import { Link } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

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
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Pricing</p>
          <h2 id="pricing-heading" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Pay per session. That&apos;s it.
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Mentors set their own rates — these are typical MentorChai prices. No subscriptions.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-md gap-6 md:max-w-none md:grid-cols-3 md:gap-4 lg:gap-6">
          {tiers.map((tier) => (
            <Card
              key={tier.name}
              className={
                tier.featured
                  ? "relative h-full border-primary shadow-none"
                  : "relative h-full"
              }
            >
              {tier.featured && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground">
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
                  className={
                    tier.featured
                      ? "w-full bg-accent text-accent-foreground hover:bg-accent/90 dark:hover:bg-amber-300"
                      : "w-full"
                  }
                  variant={tier.featured ? "default" : "outline"}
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
