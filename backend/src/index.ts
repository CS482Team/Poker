import "dotenv/config"
import { createServer } from "http"
import { app } from "./app"
import { startPresenceSweep } from "./controller/PresenceController"
import { initSocket } from "./socket/io"

const port = process.env.PORT
const server = createServer(app)
initSocket(server)
startPresenceSweep()
server.listen(port, () => console.log(`backend on :${port}`))
