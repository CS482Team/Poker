import { getAllTables } from "../dao/TableDAO"
import { connectedUserIds } from "../socket/io"
import { removeFromTable } from "./GameController"
import { sweepDisconnected } from "./PresenceController"

jest.mock("../dao/TableDAO", () => ({ getAllTables: jest.fn() }))
jest.mock("../socket/io", () => ({ connectedUserIds: jest.fn() }))
jest.mock("../dao/GameDAO", () => ({ gameDAO: { findByTable: jest.fn().mockReturnValue({}) } }))
jest.mock("./GameController", () => ({ removeFromTable: jest.fn(), tryStartGame: jest.fn() }))

const table = { id: "t1", seats: [{ userId: "a" }, { userId: "b" }] }

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(getAllTables).mockResolvedValue([table] as never)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe("disconnect sweep", () => {
  it("removes a seated player with no socket after the grace period", async () => {
    const clock = jest.spyOn(Date, "now").mockReturnValue(0)
    jest.mocked(connectedUserIds).mockResolvedValue(new Set(["a"]))
    await sweepDisconnected()
    expect(removeFromTable).not.toHaveBeenCalled()
    clock.mockReturnValue(60000)
    await sweepDisconnected()
    expect(removeFromTable).toHaveBeenCalledWith("t1", "b", "was removed after disconnecting")
  })

  it("does nothing while the socket server is down", async () => {
    jest.mocked(connectedUserIds).mockResolvedValue(null)
    await sweepDisconnected()
    expect(removeFromTable).not.toHaveBeenCalled()
  })
})
