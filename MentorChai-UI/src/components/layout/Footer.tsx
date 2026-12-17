import { Globe, Mail, MessageSquare, Rss } from "lucide-react"
import { Link } from "react-router-dom"

import { Logo } from "./Navbar"

const currentYear = new Date().getFullYear()

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "How it works", href: "/how-it-works" },
      { label: "Pricing", href: "/pricing" },
      { label: "Mentors", href: "/mentors" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact Us", href: "/contact-us" },
      { label: "FAQs", href: "/faqs" },
    ],
  },
  {
    title: "Legal",
    links: [{ label: "Privacy Policy", href: "/privacy-policy" }],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Sign up", href: "/register" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
]

const socials = [
  { label: "Website", icon: Globe },
  { label: "Email", icon: Mail },
  { label: "Community chat", icon: MessageSquare },
  { label: "Blog feed", icon: Rss },
]

const linkClass =
  "text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:text-primary"

export function Footer() {
  return (
    <footer className="border-t border-border bg-secondary/40 dark:bg-secondary/25">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Short, flexible, affordable live mentorship — so education fits your
              schedule and your budget.
            </p>
            <div className="flex gap-2">
              {socials.map(({ label, icon: Icon }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={`MentorChai on ${label}`}
                  className="flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground shadow-xs transition-colors hover:border-primary/50 hover:bg-secondary hover:text-primary"
                >
                  <Icon className="size-4" aria-hidden />
                </a>
              ))}
            </div>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-sm font-semibold tracking-wide text-foreground">{column.title}</h3>
              <ul className="mt-3.5 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href + link.label}>
                    {link.href.startsWith("/") && link.href.includes("#") ? (
                      <a href={link.href} className={linkClass}>
                        {link.label}
                      </a>
                    ) : (
                      <Link to={link.href} className={linkClass}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="sm:col-span-2 lg:col-span-1">
            <h3 className="text-sm font-semibold tracking-wide text-foreground">Start learning</h3>
            <p className="mt-3.5 text-sm leading-relaxed text-muted-foreground">
              Book a 30-minute session today — from just ৳150.
            </p>
            <Link
              to="/mentors"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Browse mentors →
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {currentYear} MentorChai. Brewed with care.</p>
          <p>Teal for focus, amber for the good stuff.</p>
        </div>
      </div>
    </footer>
  )
}
