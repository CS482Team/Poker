import { render, screen, waitFor } from "@testing-library/react"
import AuthCallbackPage from "@/app/auth/callback/page"
import { supabase } from "@/app/supabaseClient"

const mockReplace = jest.fn()

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

jest.mock("@/app/supabaseClient", () => ({
  supabase: {
    auth: {
      exchangeCodeForSession: jest.fn(),
      verifyOtp: jest.fn(),
      getSession: jest.fn(),
    },
  },
}))

beforeEach(() => {
  jest.resetAllMocks()
  window.history.replaceState({}, "", "/auth/callback")
})

describe("AuthCallbackPage", () => {
  it("redirects to the next path after exchanging a PKCE code", async () => {
    window.history.replaceState({}, "", "/auth/callback?next=/auth/reset-password&code=abc")
    jest.mocked(supabase.auth.exchangeCodeForSession).mockResolvedValue({ data: {}, error: null } as never)
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { user: { id: "1" } } } } as never)

    render(<AuthCallbackPage />)

    await waitFor(() => expect(supabase.auth.exchangeCodeForSession).toHaveBeenCalledWith("abc"))
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/auth/reset-password"))
  })

  it("redirects recovery OTPs to /auth/reset-password", async () => {
    window.history.replaceState({}, "", "/auth/callback?token_hash=tok&type=recovery")
    jest.mocked(supabase.auth.verifyOtp).mockResolvedValue({ data: {}, error: null } as never)
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { user: { id: "1" } } } } as never)

    render(<AuthCallbackPage />)

    await waitFor(() => expect(supabase.auth.verifyOtp).toHaveBeenCalledWith({ type: "recovery", token_hash: "tok" }))
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/auth/reset-password"))
  })

  it("ignores unsafe external next redirects", async () => {
    window.history.replaceState({}, "", "/auth/callback?next=//evil.example&code=abc")
    jest.mocked(supabase.auth.exchangeCodeForSession).mockResolvedValue({ data: {}, error: null } as never)
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { user: { id: "1" } } } } as never)

    render(<AuthCallbackPage />)

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"))
  })

  it("shows an error when the callback has error_description", async () => {
    window.history.replaceState({}, "", "/auth/callback?error_description=Link+expired")

    render(<AuthCallbackPage />)

    expect(await screen.findByText("Link expired")).toBeInTheDocument()
  })
})
