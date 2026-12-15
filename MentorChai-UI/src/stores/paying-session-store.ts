import { create } from "zustand"

/**
 * Session IDs with a payment currently in flight (gateway redirect or
 * Paddle verify retries). Shared across every SessionActions instance
 * (dashboard row, notification panel) so Pay Now disables everywhere
 * for the same session, not just where it was clicked.
 */
interface PayingSessionState {
  payingIds: number[]
  startPaying: (sessionId: number) => void
  stopPaying: (sessionId: number) => void
}

export const usePayingSessionStore = create<PayingSessionState>()((set) => ({
  payingIds: [],
  startPaying: (sessionId) =>
    set((state) => (state.payingIds.includes(sessionId) ? state : { payingIds: [...state.payingIds, sessionId] })),
  stopPaying: (sessionId) =>
    set((state) => ({ payingIds: state.payingIds.filter((id) => id !== sessionId) })),
}))
