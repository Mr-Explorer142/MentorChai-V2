import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api-client"
import { payForSession, fetchSession } from "@/features/sessions/api"
import { usePayingSessionStore } from "@/stores/paying-session-store"
import type { MentorshipSession } from "@/types/api"

import { verifyPaddlePayment, type PaymentGateway } from "./api"
import { openPaddleCheckout } from "./paddle"

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

/**
 * Pay Now flow for an accepted session: initiates the chosen gateway
 * server-side (POST /sessions/{id}/pay), then either redirects to
 * SSLCommerz or opens the Paddle overlay.
 *
 * Paddle's `checkout.completed` fires before the transaction reaches
 * `paid` server-side, so verification is retried for a while; if that
 * still fails we poll the session itself in case the Paddle webhook
 * (or a delayed verify) lands it. `onPaid` runs once payment is
 * confirmed so callers can refresh sessions/notifications/stats.
 * SSLCommerz return lands via ?payment=success on the dashboard.
 */
export function usePaySession(onPaid?: () => void) {
  const payingIds = usePayingSessionStore((state) => state.payingIds)
  const startPaying = usePayingSessionStore((state) => state.startPaying)
  const stopPaying = usePayingSessionStore((state) => state.stopPaying)

  async function pay(session: MentorshipSession, gateway: PaymentGateway): Promise<void> {
    startPaying(session.id)
    try {
      const result = await payForSession(session.id, gateway)

      if (result.gateway === "paddle") {
        if (!result.transactionId) {
          throw new Error("Paddle did not return a checkout transaction. Please try again.")
        }
        let completed = false
        await openPaddleCheckout(result.transactionId, {
          onCompleted: (completedTransactionId) => {
            completed = true
            void (async () => {
              try {
                // The overlay completes before Paddle flips the
                // transaction to `paid` — retry the server-side
                // verification instead of giving up on the first 422.
                let verified = false
                let lastError: unknown = null
                for (let attempt = 0; attempt < 6 && !verified; attempt++) {
                  try {
                    await verifyPaddlePayment(session.id, completedTransactionId)
                    verified = true
                  } catch (error) {
                    lastError = error
                    if (attempt < 5) {
                      await delay(2_000)
                    }
                  }
                }

                if (!verified) {
                  // Last resort: the signed webhook may land it.
                  for (let attempt = 0; attempt < 8 && !verified; attempt++) {
                    await delay(2_500)
                    try {
                      const current = await fetchSession(String(session.id))
                      verified = current.payment_status === "paid"
                    } catch {
                      // Keep polling until the budget runs out.
                    }
                  }
                }

                if (verified) {
                  toast.success("Payment confirmed — your session is ready to join!")
                  onPaid?.()
                } else {
                  toast.error(
                    getApiErrorMessage(
                      lastError,
                      "Payment completed but could not be verified yet. Check your dashboard shortly — it updates automatically once confirmed.",
                    ),
                  )
                }
              } finally {
                stopPaying(session.id)
              }
            })()
          },
          onClose: () => {
            if (!completed) {
              stopPaying(session.id)
            }
          },
        })
      } else if (result.paymentUrl) {
        toast.success("Redirecting to secure payment…")
        window.location.assign(result.paymentUrl)
      }
    } catch (error) {
      stopPaying(session.id)
      toast.error(getApiErrorMessage(error, "Could not start payment. Please try again."))
    }
  }

  return { payingIds, pay }
}
