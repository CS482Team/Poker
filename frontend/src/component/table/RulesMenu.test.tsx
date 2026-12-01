import { fireEvent, render, screen } from "@testing-library/react"
import RulesMenu from "@/component/table/RulesMenu"
import { HAND_RANKINGS } from "@/util/HandRankings"
import { Activity } from "react"

function openMenu() {
  render(<RulesMenu />)
  fireEvent.click(screen.getByRole("button", { name: "Rules" }))
}

describe("RulesMenu", () => {
  it("is closed until the button is clicked", () => {
    render(<RulesMenu />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("opens on the hand rankings, best hand first", () => {
    openMenu()
    const rows = screen.getAllByRole("listitem")
    expect(rows).toHaveLength(10)
    expect(rows[0]).toHaveTextContent("Royal Flush")
    expect(rows[9]).toHaveTextContent("High Card")
  })

  it("explains the order of the game in the rules section", () => {
    openMenu()
    fireEvent.click(screen.getAllByRole("button", { name: "Rules" })[1]!)
    expect(screen.getByRole("heading", { name: "Order of the game" })).toBeInTheDocument()
    const steps = screen.getAllByRole("listitem").slice(0, 6).map((li) => li.querySelector("b")!.textContent)
    expect(steps).toEqual(["Ante.", "Deal.", "First bets.", "Draw.", "Second bets.", "Showdown."])
  })

  it("closes with the button, the close button or Escape", () => {
    openMenu()
    const button = screen.getByRole("button", { name: "Rules", expanded: true })
    fireEvent.click(button)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.click(screen.getByRole("button", { name: "Close" }))
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    fireEvent.click(button)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("closes when you leave the page", () => {
    // Next keeps the page you left mounted but hidden, with Activity
    const page = (mode: "visible" | "hidden") => <Activity mode={mode}><RulesMenu /></Activity>
    const { rerender } = render(page("visible"))
    fireEvent.click(screen.getByRole("button", { name: "Rules" }))
    rerender(page("hidden"))
    expect(document.querySelector(".rules-menu.open")).toBeNull()
  })

  it("stays open while you play", () => {
    openMenu()
    fireEvent.mouseDown(document.body)
    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })
})

describe("HAND_RANKINGS", () => {
  it("gives five different cards for every hand", () => {
    for (const { cards } of HAND_RANKINGS) {
      expect(new Set(cards.map((c) => `${c.rank}${c.suit}`)).size).toBe(5)
    }
  })
})
