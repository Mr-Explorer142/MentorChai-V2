import { Suspense, lazy, useEffect } from "react"
import {
  createBrowserRouter,
  Outlet,
  useLocation,
  useNavigationType,
} from "react-router-dom"

import { ProtectedRoute } from "@/components/common/ProtectedRoute"
import { Footer } from "@/components/layout/Footer"
import { Navbar } from "@/components/layout/Navbar"
import { AboutPage } from "@/pages/AboutPage"
import { AuthCallbackPage } from "@/pages/AuthCallbackPage"
import { BookingPage } from "@/pages/BookingPage"
import { ContactPage } from "@/pages/ContactPage"
import { DashboardPage } from "@/pages/DashboardPage"
import { HomePage } from "@/pages/HomePage"
import { LoginPage } from "@/pages/LoginPage"
import { MentorProfilePage } from "@/pages/MentorProfilePage"
import { FaqsPage } from "@/pages/FaqsPage"
import { FeaturesPage } from "@/pages/FeaturesPage"
import { HowItWorksPage } from "@/pages/HowItWorksPage"
import { MentorsPage } from "@/pages/MentorsPage"
import { PricingPage } from "@/pages/PricingPage"
import { PrivacyPolicyPage } from "@/pages/PrivacyPolicyPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { ProfilePage } from "@/pages/ProfilePage"
import { ProfileEditPage } from "@/pages/ProfileEditPage"
import { RegisterPage } from "@/pages/RegisterPage"
import { VerifyEmailPage } from "@/pages/VerifyEmailPage"
import { StudentProfilePage } from "@/pages/StudentProfilePage"
// Lazy: keeps the Agora SDK out of the initial bundle.
const VideoSessionPage = lazy(() =>
  import("@/pages/VideoSessionPage").then((module) => ({ default: module.VideoSessionPage })),
)

/**
 * Scroll management for SPA navigation.
 *
 * Without this, React Router swaps the page content but keeps the previous
 * scroll offset — so navigating from the bottom of the homepage lands you
 * halfway down the next page. Rules:
 * - New page (PUSH/REPLACE), no hash  → jump instantly to the top
 *   ("instant", bypassing the CSS smooth-scroll so it doesn't animate).
 * - Same page or new page WITH a hash (e.g. /#pricing) → scroll to that
 *   section instead of the top.
 * - Browser Back/Forward (POP) → leave the browser's native restoration alone.
 */
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (navigationType === "POP") {
      return
    }

    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        // Wait a frame so the routed page has rendered its sections.
        requestAnimationFrame(() => {
          target.scrollIntoView({ behavior: "auto", block: "start" })
        })
        return
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior })
  }, [pathname, hash, navigationType])

  return null
}

function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <ScrollToTop />
      <Navbar />
      <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Outlet />
      </div>
      <Footer />
    </div>
  )
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/features", element: <FeaturesPage /> },
      { path: "/how-it-works", element: <HowItWorksPage /> },
      { path: "/pricing", element: <PricingPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/contact-us", element: <ContactPage /> },
      { path: "/faqs", element: <FaqsPage /> },
      { path: "/privacy-policy", element: <PrivacyPolicyPage /> },
      { path: "/auth/callback", element: <AuthCallbackPage /> },
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
      { path: "/verify-email", element: <VerifyEmailPage /> },
      { path: "/mentors", element: <MentorsPage /> },
      { path: "/mentors/:id", element: <MentorProfilePage /> },
      {
        path: "/mentors/:id/book",
        element: (
          <ProtectedRoute>
            <BookingPage />
          </ProtectedRoute>
        ),
      },
      { path: "/students/:id", element: <StudentProfilePage /> },
      {
        path: "/sessions/:id/video",
        element: (
          <ProtectedRoute>
            <Suspense
              fallback={
                <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6" aria-label="Loading video call" />
              }
            >
              <VideoSessionPage />
            </Suspense>
          </ProtectedRoute>
        ),
      },
      {
        path: "/profile",
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/profile/edit",
        element: (
          <ProtectedRoute>
            <ProfileEditPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/dashboard",
        element: (
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        ),
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
])
