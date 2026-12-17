import { render, screen } from "@testing-library/react"
import ResponsiveView from "@/mobile/ResponsiveView"

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: jest.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    })),
  })
}

describe("ResponsiveView & useIsMobile", () => {
  it("renders desktop view when viewport is >= 768px", () => {
    mockMatchMedia(false)
    render(<ResponsiveView desktop={<div>Desktop Layout</div>} mobile={<div>Mobile Layout</div>} />)
    expect(screen.getByText("Desktop Layout")).toBeInTheDocument()
    expect(screen.queryByText("Mobile Layout")).not.toBeInTheDocument()
  })

  it("renders mobile view when viewport is < 768px", () => {
    mockMatchMedia(true)
    render(<ResponsiveView desktop={<div>Desktop Layout</div>} mobile={<div>Mobile Layout</div>} />)
    expect(screen.getByText("Mobile Layout")).toBeInTheDocument()
    expect(screen.queryByText("Desktop Layout")).not.toBeInTheDocument()
  })
})
