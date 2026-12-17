import { droppedPlayers, forgetPresence } from "./PresenceService"

const GRACE = 1000

afterEach(() => {
  forgetPresence("t1", "a")
  forgetPresence("t1", "b")
})

describe("presence", () => {
  it("drops a seated player once their socket has been gone past the grace period", () => {
    expect(droppedPlayers("t1", ["a"], new Set(), GRACE, 0)).toEqual([])
    expect(droppedPlayers("t1", ["a"], new Set(), GRACE, 500)).toEqual([])
    expect(droppedPlayers("t1", ["a"], new Set(), GRACE, 1000)).toEqual(["a"])
  })

  it("keeps a player who reconnects inside the grace period", () => {
    droppedPlayers("t1", ["a"], new Set(), GRACE, 0)
    droppedPlayers("t1", ["a"], new Set(["a"]), GRACE, 500)
    expect(droppedPlayers("t1", ["a"], new Set(), GRACE, 2000)).toEqual([])
  })

  it("leaves connected players alone", () => {
    expect(droppedPlayers("t1", ["a", "b"], new Set(["a", "b"]), GRACE, 5000)).toEqual([])
  })
})
