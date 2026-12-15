/**
 * Minimal Paddle.js (v2) loader for the overlay checkout.
 *
 * Loads the CDN script once, initializes it with the public client-side
 * token (+ sandbox environment), and opens a checkout for a
 * server-created transaction. Completion is reported via a
 * `checkout.completed` eventCallback — callers must still verify the
 * transaction server-side before trusting it.
 */

interface PaddleCheckoutEvent {
  name: string
  data?: { transaction_id?: string; id?: string }
}

interface PaddleSdk {
  Environment: { set: (environment: "sandbox" | "live") => void }
  Initialize: (options: {
    token: string
    eventCallback?: (event: PaddleCheckoutEvent) => void
  }) => void
  Checkout: {
    open: (options: {
      transactionId: string
      settings?: { displayMode?: string; theme?: string; locale?: string }
    }) => void
  }
}

declare global {
  interface Window {
    Paddle?: PaddleSdk
  }
}

const PADDLE_SCRIPT_URL = "https://cdn.paddle.com/paddle/v2/paddle.js"

let scriptPromise: Promise<PaddleSdk> | null = null
let initialized = false
let currentHandlers: PaddleCheckoutHandlers | null = null

export interface PaddleCheckoutHandlers {
  onCompleted: (transactionId: string) => void
  onClose?: () => void
}

function loadPaddleSdk(): Promise<PaddleSdk> {
  if (window.Paddle) {
    return Promise.resolve(window.Paddle)
  }
  scriptPromise ??= new Promise<PaddleSdk>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = PADDLE_SCRIPT_URL
    script.async = true
    script.onload = () => {
      if (window.Paddle) {
        resolve(window.Paddle)
      } else {
        reject(new Error("Paddle.js failed to initialize."))
      }
    }
    script.onerror = () => reject(new Error("Could not load the Paddle checkout script."))
    document.head.appendChild(script)
  })
  return scriptPromise
}

/**
 * Open the Paddle overlay checkout for a server-created transaction.
 * `onCompleted` receives the completed transaction id (verify it
 * server-side before granting anything); `onClose` fires when the
 * overlay closes.
 */
export async function openPaddleCheckout(
  transactionId: string,
  handlers: PaddleCheckoutHandlers,
): Promise<void> {
  const token = import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string | undefined
  if (!token) {
    throw new Error("Paddle checkout is not configured (missing client token).")
  }

  const paddle = await loadPaddleSdk()
  currentHandlers = handlers

  if (!initialized) {
    const environment =
      (import.meta.env.VITE_PADDLE_ENVIRONMENT as string | undefined) === "live" ? "live" : "sandbox"
    if (environment === "sandbox") {
      paddle.Environment.set("sandbox")
    }
    paddle.Initialize({
      token,
      eventCallback: (event) => {
        if (event.name === "checkout.completed") {
          const completedId = event.data?.transaction_id ?? event.data?.id ?? transactionId
          currentHandlers?.onCompleted(completedId)
        } else if (event.name === "checkout.closed") {
          currentHandlers?.onClose?.()
        }
      },
    })
    initialized = true
  }

  paddle.Checkout.open({
    transactionId,
    settings: { displayMode: "overlay", theme: "light", locale: "en" },
  })
}
