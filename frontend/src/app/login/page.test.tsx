import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import Home from "@/app/login/page"

const mockPush = jest.fn()

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}))

jest.mock("@/service/TableService", () => ({
  fetchTables: jest.fn().mockResolvedValue([]),
}))

jest.mock("@/app/supabaseClient.ts", () => ({
  supabase: {
    auth: {
      signInAnonymously: jest.fn().mockResolvedValue({ error: null }),
      signInWithPassword: jest.fn().mockResolvedValue({ data: { user: { email: "a@b.com" } }, error: null }),
    },
  },
}))

describe("Home", () => {
  it("signs in", async () => {
    await act(async () => { render(<Home />) })
    fireEvent.change(screen.getByPlaceholderText("Email"), { target: { value: "a@b.com" } })
    fireEvent.change(screen.getByPlaceholderText("Password"), { target: { value: "secret1" } })
    fireEvent.click(screen.getByRole("button", { name: "Log in" }))
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/"))
  })

  it("plays as guest with a display name", async () => {
    await act(async () => { render(<Home />) })
    fireEvent.click(screen.getByText("Play as Guest"))
    const nameInput = screen.getByLabelText("Display Name")
    expect((nameInput as HTMLInputElement).value).toMatch(/^Guest\d{4}$/)
    fireEvent.change(nameInput, { target: { value: "CoolPlayer" } })
    fireEvent.click(screen.getByRole("button", { name: "Join as CoolPlayer" }))
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith("/"))
  })

  it("opens the password reset form from Forgot password", async () => {
    await act(async () => { render(<Home />) })
    fireEvent.click(screen.getByText("Forgot password?"))
    expect(screen.getByRole("dialog", { name: "Reset your password" })).toBeInTheDocument()
  })
})
