import { render, screen, waitFor } from "@testing-library/react"
import AuthGate from "./AuthGate"

const mockReplace = jest.fn()
let mockPathname = "/login"

jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ replace: mockReplace }),
}))

const mockGetSession = jest.fn()
jest.mock("@/app/supabaseClient", () => ({
  supabase: { auth: { getSession: (...a: unknown[]) => mockGetSession(...a) } },
}))

beforeEach(() => { mockReplace.mockClear(); mockGetSession.mockClear() })

describe("AuthGate", () => {
  it("renders children on public pages", () => {
    mockPathname = "/login"
    render(<AuthGate><p>hello</p></AuthGate>)
    expect(screen.getByText("hello")).toBeInTheDocument()
  })

  it("redirects to login when no session", async () => {
    mockPathname = "/"
    mockGetSession.mockResolvedValue({ data: { session: null } })
    render(<AuthGate><p>hidden</p></AuthGate>)
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/login"))
  })

  it("renders children when session exists", async () => {
    mockPathname = "/"
    mockGetSession.mockResolvedValue({ data: { session: { user: {} } } })
    render(<AuthGate><p>content</p></AuthGate>)
    await waitFor(() => expect(screen.getByText("content")).toBeInTheDocument())
  })
})
