import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import ResetPasswordPage from "@/app/auth/reset-password/page"
import { supabase } from "@/app/supabaseClient"

const mockReplace = jest.fn()
const mockUnsubscribe = jest.fn()

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace }),
}))

jest.mock("@/app/components/AuthBrand", () => function MockAuthBrand() { return <div /> })

jest.mock("@/app/supabaseClient", () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
      updateUser: jest.fn(),
    },
  },
}))

beforeEach(() => {
  jest.resetAllMocks()
  jest.mocked(supabase.auth.onAuthStateChange).mockReturnValue({
    data: { subscription: { unsubscribe: mockUnsubscribe } },
  } as never)
})

describe("ResetPasswordPage", () => {
  it("shows an expired-link message when there is no session", async () => {
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: null } } as never)

    render(<ResetPasswordPage />)

    expect(await screen.findByRole("alert")).toHaveTextContent("invalid or has expired")
    fireEvent.click(screen.getByRole("button", { name: "Back to sign in" }))
    expect(mockReplace).toHaveBeenCalledWith("/login")
  })

  it("validates matching passwords before calling updateUser", async () => {
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { user: { id: "1" } } } } as never)

    render(<ResetPasswordPage />)

    fireEvent.change(await screen.findByLabelText("New password"), { target: { value: "secret1" } })
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "secret2" } })
    fireEvent.click(screen.getByRole("button", { name: "Update password" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("Passwords don't match.")
    expect(supabase.auth.updateUser).not.toHaveBeenCalled()
  })

  it("updates the password via Supabase and lets the user continue", async () => {
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { user: { id: "1" } } } } as never)
    jest.mocked(supabase.auth.updateUser).mockResolvedValue({ data: { user: { id: "1" } }, error: null } as never)

    render(<ResetPasswordPage />)

    fireEvent.change(await screen.findByLabelText("New password"), { target: { value: "newsecret1" } })
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "newsecret1" } })
    fireEvent.click(screen.getByRole("button", { name: "Update password" }))

    await waitFor(() => expect(supabase.auth.updateUser).toHaveBeenCalledWith({ password: "newsecret1" }))
    expect(await screen.findByRole("status")).toHaveTextContent("Your password has been updated.")
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(mockReplace).toHaveBeenCalledWith("/")
  })

  it("shows Supabase updateUser errors", async () => {
    jest.mocked(supabase.auth.getSession).mockResolvedValue({ data: { session: { user: { id: "1" } } } } as never)
    jest.mocked(supabase.auth.updateUser).mockResolvedValue({
      data: { user: null },
      error: { message: "New password should be different from the old password." },
    } as never)

    render(<ResetPasswordPage />)

    fireEvent.change(await screen.findByLabelText("New password"), { target: { value: "secret1" } })
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "secret1" } })
    fireEvent.click(screen.getByRole("button", { name: "Update password" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("New password should be different")
  })
})
