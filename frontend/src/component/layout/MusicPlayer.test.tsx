import { fireEvent, render } from "@testing-library/react"
import MusicPlayer from "@/component/layout/MusicPlayer"
import { startMusic, stopMusic } from "@/service/SoundService"

const mockUsePathname = jest.fn(() => "/")

jest.mock("next/navigation", () => ({ usePathname: () => mockUsePathname() }))
jest.mock("@/service/SoundService", () => ({ startMusic: jest.fn(), stopMusic: jest.fn() }))

describe("MusicPlayer", () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUsePathname.mockReturnValue("/")
  })

  it("waits for the player's first click or key press before starting music (browsers block it until then)", () => {
    render(<MusicPlayer />)
    expect(startMusic).not.toHaveBeenCalled()
    fireEvent.pointerDown(document.body)
    expect(startMusic).toHaveBeenCalledTimes(1)
  })

  it("starts it only once", () => {
    render(<MusicPlayer />)
    fireEvent.keyDown(document.body, { key: "a" })
    fireEvent.pointerDown(document.body)
    expect(startMusic).toHaveBeenCalledTimes(1)
  })

  it.each(["/login", "/signup"])("stops music and does not start it on %s where there is no volume control", (path) => {
    mockUsePathname.mockReturnValue(path)
    render(<MusicPlayer />)
    fireEvent.pointerDown(document.body)
    fireEvent.keyDown(document.body, { key: "a" })
    expect(stopMusic).toHaveBeenCalledTimes(1)
    expect(startMusic).not.toHaveBeenCalled()
  })
})
