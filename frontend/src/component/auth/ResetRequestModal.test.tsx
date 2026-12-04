import { fireEvent, render, screen } from "@testing-library/react"
import ResetRequestModal from "@/component/auth/ResetRequestModal"
import { supabase } from "@/app/supabaseClient"

jest.mock("@/app/supabaseClient", () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: jest.fn(),
    },
  },
}))

beforeEach(() => jest.resetAllMocks())

describe("ResetRequestModal", () => {
  it("starts with the email already typed on the sign-in form", () => {
    render(<ResetRequestModal email="maya@test.local" onClose={jest.fn()} />)
    expect(screen.getByLabelText("Your email")).toHaveValue("maya@test.local")
  })

  it("sends a reset email via Supabase without saying whether the account exists", async () => {
    jest.mocked(supabase.auth.resetPasswordForEmail).mockResolvedValue({ data: {}, error: null } as never)
    render(<ResetRequestModal email="" onClose={jest.fn()} />)
    fireEvent.change(screen.getByLabelText("Your email"), { target: { value: " maya@test.local " } })
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }))
    expect(await screen.findByRole("status")).toHaveTextContent("If that email has an account")
    expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith("maya@test.local", {
      redirectTo: `${location.origin}/auth/callback?next=/auth/reset-password`,
    })
  })

  it("shows why sending the reset email failed", async () => {
    jest.mocked(supabase.auth.resetPasswordForEmail).mockResolvedValue({
      data: null,
      error: { message: "Too many requests. Try again in a few minutes" },
    } as never)
    render(<ResetRequestModal email="maya@test.local" onClose={jest.fn()} />)
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many requests")
  })

  it("closes", () => {
    const onClose = jest.fn()
    render(<ResetRequestModal email="" onClose={onClose} />)
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).toHaveBeenCalled()
  })
})
