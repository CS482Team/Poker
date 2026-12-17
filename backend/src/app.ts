import express from "express"
import compression from "compression"
import cors from "cors"

import { adRouter } from "./route/AdRouter"
import { adminRouter } from "./route/AdminRouter"
import { eventRouter } from "./route/EventRouter"
import { friendRouter } from "./route/FriendRouter"
import { gameRouter } from "./route/GameRouter"
import { reportRouter } from "./route/ReportRouter"
import { shopRouter } from "./route/ShopRouter"
import { tableRouter } from "./route/TableRouter"
import { userRouter } from "./route/UserRouter"

export const app = express()
app.use(compression())
app.use(cors({ origin: process.env.FRONTEND_URL || true, maxAge: 86400 }))
app.use("/users/me/avatar", express.json({ limit: "5mb" }))
app.use("/admin/ads", express.json({ limit: "5mb" }))
app.use(express.json({ limit: "100kb" }))
app.get("/health", (_, res) => res.json({ ok: true }))
app.use("/admin", adminRouter)
app.use("/ads", adRouter)
app.use("/reports", reportRouter)
app.use("/events", eventRouter)
app.use("/friends", friendRouter)
app.use("/shop", shopRouter)
app.use("/tables", tableRouter)
app.use(gameRouter)
app.use("/users", userRouter)
