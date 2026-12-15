import { useState } from "react"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api-client"
import { payForSession } from "@/features/sessions/api"
import type { MentorshipSession } from "@/types/api"

import { verifyPaddlePayment, type PaymentGateway } from "./api"
import { openPaddleCheckout } from "./paddle"

/**
 * Pay Now flow for an accepted session: initiates the chosen gateway
 * server-side (POST /sessions/{id}/pay), then either redirects to
 * SSLCommerz or opens the Paddle overlay and verifies on completion.
 * `onPaid` runs after a verified/redirect-initiated payment so callers
 * can refresh queries (SSLCommerz return lands via ?payment=success).
 */
export function usePaySession(onPaid?: () => void) {
  const [payingSessionId, setPayingSessionId] = useState<number | null>(null)

  async function pay(session: MentorshipSession, gateway: PaymentGateway): Promise<void> {
    setPayingSessionId(session.id)
    try {
      const result = await payForSession(session.id, gateway)

      if (result.gateway === "paddle") {
        if (!result.transactionId) {
          throw new Error("Paddle did not return a checkout transaction. Please try again.")
        }
        await openPaddleCheckout(result.transactionId, {
          onCompleted: (completedTransactionId) => {
            void (async () => {
              try {
                await verifyPaddlePayment(session.id, completedTransactionId)
                toast.success("Payment confirmed — your session is ready to join!")
                onPaid?.()
              } catch (error) {
                toast.error(
                  getApiErrorMessage(error, "Payment completed but could not be verified yet. Check your dashboard shortly."),
                )
              } finally {
                setPayingSessionId(null)
              }
            })()
          },
          onClose: () => setPayingSessionId(null),
        })
      } else if (result.paymentUrl) {
        toast.success("Redirecting to secure payment…")
        window.location.assign(result.paymentUrl)
      }
    } catch (error) {
      setPayingSessionId(null)
      toast.error(getApiErrorMessage(error, "Could not start payment. Please try again."))
    }
  }

  return { payingSessionId, pay }
}
